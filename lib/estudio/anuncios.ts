// Validación pura de los anuncios que devuelve la búsqueda web. Lo que no cumple se descarta; nunca se inventa.
import { z } from 'zod';
import { dominioPermitido } from '@/lib/radar/anuncios';
import type { CrudoComparable } from '@/lib/estudio/calculo';

const numero = z.preprocess((v) => {
  if (typeof v === 'number') return v;
  if (typeof v === 'string') { const n = Number(v.replace(/[^0-9.]/g, '')); return v.trim() === '' ? undefined : n; }
  return undefined;
}, z.number().positive().finite());

const opcional = <T extends z.ZodType>(t: T) => z.preprocess((v) => (v === '' || v === undefined ? null : v), t.nullable());

const anuncioZ = z.object({
  url: z.string().url().max(600).refine((u) => /^https?:\/\//i.test(u)),
  fuente: z.string().trim().max(80).optional().default(''),
  tipo: z.string().trim().max(60).optional().default(''),
  zona: z.string().trim().max(80).optional().default(''),
  precio: numero,
  moneda: z.string().trim().max(30),
  m2: numero,
  unidad_m2: z.string().trim().max(20).optional().default('m²'),
  dormitorios: opcional(numero).optional().default(null),
  fecha_publicacion: z.string().trim().max(40).nullable().optional().default(null),
});

export const RESPUESTA_ESTUDIO_WEB = z.object({ anuncios: z.array(z.unknown()).default([]) });

/** Anuncios válidos, de portales permitidos y sin repetir url. */
export function leerAnunciosWeb(crudos: unknown[], dominios: string[], tipoDefecto: string, zonaDefecto: string): CrudoComparable[] {
  const vistos = new Set<string>();
  const salida: CrudoComparable[] = [];
  for (const c of crudos) {
    const r = anuncioZ.safeParse(c);
    if (!r.success) continue; // sin precio o sin m², url mala, etc.
    const a = r.data;
    if (dominios.length && !dominioPermitido(a.url, dominios)) continue;
    if (vistos.has(a.url)) continue;
    vistos.add(a.url);
    salida.push({
      origen: 'web', portal: a.fuente || 'Portal', url: a.url, tipo: a.tipo || tipoDefecto, zona: a.zona || zonaDefecto,
      m2: a.m2, unidadM2: a.unidad_m2, dormitorios: a.dormitorios ?? null, precio: a.precio, moneda: a.moneda,
      fechaPublicacion: a.fecha_publicacion || null,
    });
  }
  return salida;
}
