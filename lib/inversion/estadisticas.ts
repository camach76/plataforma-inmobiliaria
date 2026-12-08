import { z } from 'zod';
import { dominioPermitido } from '@/lib/radar/anuncios';

/** Parte pura del estudio de mercado de rentas (sin llamadas externas): validar, convertir y calcular. */

export type Comparable = { url: string; fuente: string; titulo: string; renta: number; moneda: 'US$' | 'Q'; m2: number; rentaM2Usd: number };
export type EstadisticasRenta = { comparables: Comparable[]; minM2: number | null; maxM2: number | null; medianaM2: number | null };

const numero = z.preprocess((v) => {
  if (typeof v === 'number') return v;
  if (typeof v === 'string') { const n = Number(v.replace(/[^0-9.]/g, '')); return v.trim() === '' ? undefined : n; }
  return undefined;
}, z.number().positive().finite());

const monedaZ = z.preprocess((v) => {
  const s = String(v ?? '').toLowerCase();
  if (/q|gtq|quetzal/.test(s) && !/us/.test(s)) return 'Q';
  if (/us|\$|d[oó]lar/.test(s)) return 'US$';
  return undefined;
}, z.enum(['US$', 'Q']));

const anuncioZ = z.object({
  url: z.string().url().max(600).refine((u) => /^https?:\/\//i.test(u)),
  fuente: z.string().trim().max(80).optional().default(''),
  titulo: z.string().trim().max(200).optional().default(''),
  renta_mensual: numero,
  moneda: monedaZ,
  m2: numero,
});

export const RESPUESTA_ESTUDIO = z.object({
  anuncios: z.array(z.unknown()).default([]),
  mercado: z.array(z.string()).default([]),
});

export const mediana = (xs: number[]): number => {
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

/** Valida los anuncios de renta, convierte a dólares y calcula mín., máx. y mediana por m². */
export function calcularEstadisticas(crudos: unknown[], dominios: string[], tipoCambio: number): EstadisticasRenta {
  const vistos = new Set<string>();
  const comparables: Comparable[] = [];
  for (const c of crudos) {
    const r = anuncioZ.safeParse(c);
    if (!r.success) continue;
    const a = r.data;
    if (dominios.length && !dominioPermitido(a.url, dominios)) continue;
    if (vistos.has(a.url)) continue;
    const rentaUsd = a.moneda === 'Q' ? a.renta_mensual / tipoCambio : a.renta_mensual;
    const rentaM2Usd = rentaUsd / a.m2;
    if (rentaM2Usd < 1 || rentaM2Usd > 150) continue; // fuera de lo razonable: casi seguro un error de lectura
    vistos.add(a.url);
    comparables.push({ url: a.url, fuente: a.fuente, titulo: a.titulo, renta: a.renta_mensual, moneda: a.moneda, m2: a.m2, rentaM2Usd: Math.round(rentaM2Usd * 100) / 100 });
  }
  if (!comparables.length) return { comparables, minM2: null, maxM2: null, medianaM2: null };
  const v = comparables.map((c) => c.rentaM2Usd);
  return { comparables, minM2: Math.min(...v), maxM2: Math.max(...v), medianaM2: mediana(v) };
}

/** Saca el objeto JSON de la respuesta de Claude. */
export function extraerObjeto(texto: string): unknown {
  const cerca = texto.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const base = cerca ? cerca[1] : texto;
  const i = base.indexOf('{');
  const j = base.lastIndexOf('}');
  if (i < 0 || j <= i) return null;
  try { return JSON.parse(base.slice(i, j + 1)); } catch { return null; }
}
