'use server';

import { after } from 'next/server';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requerirEquipoAccion, type MiembroEquipo } from '@/lib/panel/auth';
import { supabaseServidor } from '@/lib/supabase/servidor';
import { agregarAnuncioManual, buscarParaComprador, puedeBuscar } from '@/lib/radar/correr';
import { ESTADOS_EXTERNA } from '@/lib/radar/config';

async function equipo(): Promise<MiembroEquipo | null> {
  try { return await requerirEquipoAccion(); } catch { return null; }
}
const SESION = { ok: false as const, error: 'Su sesión venció. Vuelva a entrar.' };

/** Botón "Buscar en el mercado": responde enseguida y busca en segundo plano. */
export async function buscarEnMercado(compradorId: unknown): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!(await equipo())) return SESION;
  const id = z.uuid().safeParse(compradorId);
  if (!id.success) return { ok: false, error: 'Dato inválido.' };
  const permiso = await puedeBuscar(id.data);
  if (!permiso.ok) return permiso;
  after(async () => { await buscarParaComprador(id.data, 'manual'); });
  return { ok: true };
}

const esquemaAnuncio = z.object({
  url: z.string().trim().max(2000).optional(),
  texto: z.string().trim().max(8000).optional(),
}).refine((x) => (x.url && x.url.length > 0) || (x.texto && x.texto.length > 20), { message: 'Pegue el link o el texto del anuncio.' })
  .refine((x) => !x.url || /^https?:\/\/\S+$/i.test(x.url), { message: 'El link debe empezar con http:// o https://' });

export async function agregarAnuncio(entrada: unknown): Promise<
  { ok: true; titulo: string; compradoresEnSintonia: number } | { ok: false; error: string }> {
  if (!(await equipo())) return SESION;
  const v = esquemaAnuncio.safeParse(entrada);
  if (!v.success) return { ok: false, error: v.error.issues[0]?.message ?? 'Dato inválido.' };
  const r = await agregarAnuncioManual({ url: v.data.url || undefined, texto: v.data.texto || undefined });
  revalidatePath('/panel', 'layout');
  return r;
}

export async function cambiarEstadoExterna(id: unknown, estado: unknown): Promise<{ ok: true; estado: string } | { ok: false; error: string }> {
  const m = await equipo();
  if (!m) return SESION;
  const i = z.uuid().safeParse(id);
  const e = z.enum(ESTADOS_EXTERNA).safeParse(estado);
  if (!i.success || !e.success) return { ok: false, error: 'Dato inválido.' };
  const db = supabaseServidor();
  const { data: actual } = await db.from('propiedades_externas').select('estado').eq('id', i.data).maybeSingle();
  if (!actual) return { ok: false, error: 'No encontramos el anuncio.' };
  if (actual.estado === e.data) return { ok: true, estado: e.data };
  const { error } = await db.from('propiedades_externas').update({ estado: e.data }).eq('id', i.data);
  if (error) return { ok: false, error: 'No se pudo guardar el cambio.' };
  const { error: eH } = await db.from('historial').insert({ tipo: 'externa', ref_id: i.data, estado_anterior: actual.estado, estado_nuevo: e.data, usuario: m.userId });
  if (eH) console.error('historial externa', eH);
  revalidatePath('/panel', 'layout');
  return { ok: true, estado: e.data };
}

/* ----------------------------- Fuentes (solo admin) ----------------------------- */
async function admin(): Promise<MiembroEquipo | null> {
  const m = await equipo();
  return m && m.rol === 'admin' ? m : null;
}

export async function alternarFuente(id: unknown, activo: unknown): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!(await admin())) return { ok: false, error: 'Solo un administrador puede cambiar las fuentes.' };
  const i = z.number().int().positive().safeParse(id);
  const a = z.boolean().safeParse(activo);
  if (!i.success || !a.success) return { ok: false, error: 'Dato inválido.' };
  const { error } = await supabaseServidor().from('fuentes_radar').update({ activo: a.data }).eq('id', i.data);
  if (error) return { ok: false, error: 'No se pudo guardar el cambio.' };
  revalidatePath('/panel/radar', 'layout');
  return { ok: true };
}

const dominio = z.string().trim().toLowerCase()
  .transform((s) => s.replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/.*$/, ''))
  .pipe(z.string().max(120).regex(/^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/, 'Escriba solo el dominio, por ejemplo encuentra24.com'));

export async function agregarFuente(entrada: unknown): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!(await admin())) return { ok: false, error: 'Solo un administrador puede cambiar las fuentes.' };
  const v = z.object({ nombre: z.string().trim().min(2).max(80), dominio, notas: z.string().trim().max(200).optional() }).safeParse(entrada);
  if (!v.success) return { ok: false, error: v.error.issues[0]?.message ?? 'Dato inválido.' };
  // Una fuente nueva queda desactivada hasta que alguien confirme que el dominio es el correcto.
  const { error } = await supabaseServidor().from('fuentes_radar').insert({ nombre: v.data.nombre, dominio: v.data.dominio, activo: false, notas: v.data.notas || 'Verificar dominio' });
  if (error) return { ok: false, error: error.code === '23505' ? 'Ese dominio ya está en la lista.' : 'No se pudo agregar la fuente.' };
  revalidatePath('/panel/radar', 'layout');
  return { ok: true };
}
