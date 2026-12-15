'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { MIN_COMPARABLES, normalizarComparable } from '@/lib/estudio/calculo';
import { correoConfigurado, enviarEstudioPorCorreo } from '@/lib/estudio/correo';
import { bajarPdf, crearEstudioPendiente, ejecutarEstudio, sujetoDePropiedad, tituloDeSujeto } from '@/lib/estudio/motor';
import type { Comparable, Sujeto } from '@/lib/estudio/tipos';
import { requerirEquipoAccion } from '@/lib/panel/auth';
import { supabaseServidor } from '@/lib/supabase/servidor';
import { obtenerTipoCambio } from '@/lib/tipo-cambio';

type Res<T = object> = ({ ok: true } & T) | { ok: false; error: string };
const SIN_SESION = { ok: false as const, error: 'Su sesión venció. Vuelva a entrar.' };
const idZ = z.uuid();
const refrescar = () => revalidatePath('/panel', 'layout');

async function equipo(): Promise<string | null> {
  try { return (await requerirEquipoAccion()).userId; } catch { return null; }
}

/** Vuelve a buscar comparables (propios y de portales) y rehace el PDF. Usa búsquedas web. */
export async function regenerarEstudio(id: unknown): Promise<Res> {
  if (!(await equipo())) return SIN_SESION;
  const i = idZ.safeParse(id);
  if (!i.success) return { ok: false, error: 'Dato inválido.' };
  const r = await ejecutarEstudio(i.data, { buscar: true });
  refrescar();
  return r.ok ? { ok: true } : { ok: false, error: r.error ?? 'No se pudo regenerar.' };
}

/** Quita (o devuelve) comparables y rehace el cálculo y el PDF con los que quedan. No gasta búsquedas. */
export async function recalcularEstudio(id: unknown, excluidos: unknown): Promise<Res> {
  if (!(await equipo())) return SIN_SESION;
  const i = idZ.safeParse(id);
  const ex = z.array(z.number().int().min(0).max(500)).max(500).safeParse(excluidos);
  if (!i.success || !ex.success) return { ok: false, error: 'Dato inválido.' };
  const db = supabaseServidor();
  const { data } = await db.from('estudios_mercado').select('comparables').eq('id', i.data).maybeSingle();
  if (!data) return { ok: false, error: 'No existe ese estudio.' };
  const fuera = new Set(ex.data);
  const lista = ((data.comparables ?? []) as Comparable[]).map((c, k) => ({ ...c, excluido: fuera.has(k) }));
  await db.from('estudios_mercado').update({ comparables: lista }).eq('id', i.data);
  const r = await ejecutarEstudio(i.data, { buscar: false });
  refrescar();
  return r.ok ? { ok: true } : { ok: false, error: r.error ?? 'No se pudo recalcular.' };
}

/** Envía el PDF al correo del propietario (botón del equipo). */
export async function enviarEstudioAlPropietario(id: unknown): Promise<Res<{ enviadoA: string }>> {
  if (!(await equipo())) return SIN_SESION;
  const i = idZ.safeParse(id);
  if (!i.success) return { ok: false, error: 'Dato inválido.' };
  if (!correoConfigurado()) return { ok: false, error: 'Falta configurar el correo (RESEND_API_KEY y CORREO_REMITENTE). Vea GUIA_RESEND.md.' };
  const db = supabaseServidor();
  const { data: e } = await db.from('estudios_mercado').select('id, propiedad_id, estado, pdf_path').eq('id', i.data).maybeSingle();
  if (!e?.propiedad_id) return { ok: false, error: 'Este estudio no es de una propiedad registrada.' };
  if (!e.pdf_path || ['pendiente', 'generando', 'error'].includes(e.estado)) return { ok: false, error: 'El estudio todavía no tiene PDF. Regenérelo primero.' };
  const p = await sujetoDePropiedad(e.propiedad_id);
  if (!p?.correo) return { ok: false, error: 'La propiedad no tiene correo del propietario.' };
  const pdf = await bajarPdf(i.data);
  if (!pdf) return { ok: false, error: 'No se pudo leer el PDF.' };
  const r = await enviarEstudioPorCorreo({ para: p.correo, nombre: p.nombre, titulo: tituloDeSujeto(p.sujeto), pdf, nombreArchivo: 'Estudio-de-mercado-INMOBO.pdf' });
  if (!r.ok) return { ok: false, error: r.error };
  await db.from('estudios_mercado').update({ estado: 'enviado', enviado_a: p.correo, fecha_envio: new Date().toISOString(), error: null }).eq('id', i.data);
  refrescar();
  return { ok: true, enviadoA: p.correo };
}

/** Herramienta "Nuevo estudio", modo 1: 3 o más propiedades de la plataforma, comparadas entre sí. */
export async function estudioDePropiedades(ids: unknown): Promise<Res<{ id: string }>> {
  if (!(await equipo())) return SIN_SESION;
  const v = z.array(z.string().regex(/^[A-Za-z0-9]{3,20}$/)).min(MIN_COMPARABLES, `Escoja al menos ${MIN_COMPARABLES} propiedades.`).max(40).safeParse(ids);
  if (!v.success) return { ok: false, error: v.error.issues[0]?.message ?? 'Escoja al menos 3 propiedades.' };
  const { data, error } = await supabaseServidor().from('propiedades')
    .select('id, creado, tipo, zona, operacion, moneda, precio, dormitorios, m2_construccion').in('id', v.data);
  if (error) return { ok: false, error: 'No se pudieron leer las propiedades.' };
  const tc = (await obtenerTipoCambio()).valor;
  const ahora = Date.now();
  const lista: Comparable[] = [];
  for (const f of data ?? []) {
    if (f.operacion === 'Rentar') continue; // solo precios de venta
    const c = normalizarComparable({
      origen: 'propia', portal: 'INMOBO', url: null, tipo: f.tipo ?? '', zona: f.zona ?? '', m2: f.m2_construccion == null ? null : Number(f.m2_construccion),
      dormitorios: f.dormitorios, precio: f.precio == null ? null : Number(f.precio), moneda: f.moneda, fechaPublicacion: f.creado,
    }, 'US$', tc, ahora);
    if (c) lista.push(c);
  }
  if (lista.length < MIN_COMPARABLES) return { ok: false, error: `Solo ${lista.length} de las propiedades tienen precio de venta y m² de construcción. Se necesitan al menos ${MIN_COMPARABLES}.` };
  const id = await crearEstudioPendiente(null, (await equipo())!, { comparables: lista, moneda: 'US$' });
  if (!id) return { ok: false, error: 'No se pudo crear el estudio. ¿Corrió fase4_estudios.sql?' };
  const r = await ejecutarEstudio(id, { buscar: false });
  refrescar();
  return r.ok ? { ok: true, id } : { ok: false, error: r.error ?? 'No se pudo generar el estudio.' };
}

const manualZ = z.object({
  tipo: z.string().trim().min(2).max(60),
  zona: z.string().trim().min(2).max(80),
  operacion: z.enum(['Vender', 'Rentar', 'Vender y rentar']).default('Vender'),
  m2c: z.number().positive().max(100000),
  m2t: z.number().positive().max(10000000).nullable().optional(),
  dormitorios: z.number().int().min(0).max(30).nullable().optional(),
  banos: z.number().min(0).max(30).nullable().optional(),
  parqueos: z.number().int().min(0).max(30).nullable().optional(),
  precio: z.number().positive().max(1e10).nullable().optional(),
  moneda: z.enum(['Q', 'US$']),
});

/** Herramienta "Nuevo estudio", modo 2: una propiedad que no está en la plataforma (busca comparables propios y en portales). */
export async function estudioManual(entrada: unknown): Promise<Res<{ id: string; estado: string }>> {
  const quien = await equipo();
  if (!quien) return SIN_SESION;
  const v = manualZ.safeParse(entrada);
  if (!v.success) return { ok: false, error: 'Revise los datos: tipo, zona y m² de construcción son obligatorios.' };
  const d = v.data;
  const sujeto: Sujeto = {
    tipo: d.tipo, zona: d.zona, operacion: d.operacion, m2c: d.m2c, m2t: d.m2t ?? null, dormitorios: d.dormitorios ?? null,
    banos: d.banos ?? null, parqueos: d.parqueos ?? null, precio: d.precio ?? null, moneda: d.moneda,
  };
  const id = await crearEstudioPendiente(null, quien, { sujeto });
  if (!id) return { ok: false, error: 'No se pudo crear el estudio. ¿Corrió fase4_estudios.sql?' };
  const r = await ejecutarEstudio(id, { buscar: true });
  refrescar();
  if (!r.ok) return { ok: false, error: r.error ?? 'No se pudo generar el estudio.' };
  const { data } = await supabaseServidor().from('estudios_mercado').select('estado').eq('id', id).maybeSingle();
  return { ok: true, id, estado: String(data?.estado ?? '') };
}
