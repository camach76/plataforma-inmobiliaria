'use server';

import { revalidatePath } from 'next/cache';
import { after } from 'next/server';
import { z } from 'zod';
import { iniciarEstudio } from '@/lib/inversion/mercado';
import { requerirEquipoAccion } from '@/lib/panel/auth';
import { supabaseServidor } from '@/lib/supabase/servidor';

type Resultado = { ok: true } | { ok: false; error: string };

const tasa = z.number().min(0).max(40).nullable();
const opcionZ = z.object({
  producto: z.string().trim().min(1).max(120),
  tasaQ: tasa,
  tasaUsd: tasa,
  tipoCuota: z.enum(['fija', 'decreciente']),
  plazoMaxAnios: z.number().int().min(1).max(30),
  enganchePct: z.number().min(0).max(99),
  incluyeSeguros: z.boolean(),
  aplicaA: z.array(z.enum(['vivienda', 'terreno', 'comercial'])).min(1),
  nota: z.string().trim().max(500).nullable(),
  fuenteUrl: z.string().trim().max(500).refine((u) => /^https?:\/\/\S+$/i.test(u), 'Link no válido').nullable(),
  verificado: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  activo: z.boolean(),
});
export type DatosOpcion = z.input<typeof opcionZ>;

/** Guarda los cambios de una opción de financiamiento. Solo el equipo; el cliente nunca puede cambiarlas. */
export async function guardarOpcion(id: unknown, datos: unknown): Promise<Resultado> {
  try { await requerirEquipoAccion(); } catch { return { ok: false, error: 'Su sesión venció. Vuelva a entrar.' }; }
  const i = z.number().int().positive().safeParse(id);
  const d = opcionZ.safeParse(datos);
  if (!i.success) return { ok: false, error: 'Dato inválido.' };
  if (!d.success) return { ok: false, error: 'Revise los valores: ' + d.error.issues.map((x) => x.path.join('.') || x.message).join(', ') };
  const v = d.data;
  const { error } = await supabaseServidor().from('opciones_financiamiento').update({
    producto: v.producto, tasa_q: v.tasaQ, tasa_usd: v.tasaUsd, tipo_cuota: v.tipoCuota, plazo_max_anios: v.plazoMaxAnios,
    enganche_min_pct: v.enganchePct, incluye_seguros: v.incluyeSeguros, aplica_a: v.aplicaA, nota: v.nota || null,
    fuente_url: v.fuenteUrl || null, verificado: v.verificado, activo: v.activo,
  }).eq('id', i.data);
  if (error) { console.error('guardarOpcion', error); return { ok: false, error: 'No se pudo guardar. Quizá ya existe otra opción con ese nombre.' }; }
  revalidatePath('/panel/financiamiento');
  return { ok: true };
}

/** Vuelve a hacer el estudio de renta de una propiedad (ignora los 7 días). */
export async function actualizarEstudio(id: unknown): Promise<Resultado> {
  try { await requerirEquipoAccion(); } catch { return { ok: false, error: 'Su sesión venció. Vuelva a entrar.' }; }
  const i = z.string().regex(/^[A-Za-z0-9]{3,20}$/).safeParse(id);
  if (!i.success) return { ok: false, error: 'Dato inválido.' };
  after(() => iniciarEstudio(i.data, true));
  return { ok: true };
}
