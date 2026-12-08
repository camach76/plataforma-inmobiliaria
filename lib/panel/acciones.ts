'use server';

import { revalidatePath } from 'next/cache';
import { after } from 'next/server';
import { iniciarEstudio } from '@/lib/inversion/mercado';
import { z } from 'zod';
import { requerirEquipoAccion } from '@/lib/panel/auth';
import { ESTADOS_COMPRADOR, ESTADOS_PROPIEDAD } from '@/lib/panel/tipos';
import { supabaseServidor } from '@/lib/supabase/servidor';

type Resultado = { ok: true; estado: string } | { ok: false; error: string };

const idPropiedad = z.string().regex(/^[A-Za-z0-9]{3,20}$/);
const idComprador = z.uuid();

/** Cambia el estado de una propiedad y lo anota en el historial. Solo el equipo. */
export async function cambiarEstadoPropiedad(id: unknown, estado: unknown): Promise<Resultado> {
  let miembro;
  try { miembro = await requerirEquipoAccion(); } catch { return { ok: false, error: 'Su sesión venció. Vuelva a entrar.' }; }
  const i = idPropiedad.safeParse(id);
  const e = z.enum(ESTADOS_PROPIEDAD).safeParse(estado);
  if (!i.success || !e.success) return { ok: false, error: 'Dato inválido.' };

  const db = supabaseServidor();
  const { data: actual } = await db.from('propiedades').select('estado').eq('id', i.data).maybeSingle();
  if (!actual) return { ok: false, error: 'No encontramos la propiedad.' };
  if (actual.estado === e.data) return { ok: true, estado: e.data };

  if (e.data === 'Publicada') {
    const { count } = await db.from('fotos').select('id', { count: 'exact', head: true }).eq('propiedad_id', i.data);
    if (!count) return { ok: false, error: 'Para publicarla necesita al menos una foto.' };
  }
  const { error } = await db.from('propiedades').update({ estado: e.data, estado_fecha: new Date().toISOString() }).eq('id', i.data);
  if (error) return { ok: false, error: 'No se pudo guardar el cambio.' };
  const { error: eH } = await db.from('historial').insert({ tipo: 'propiedad', ref_id: i.data, estado_anterior: actual.estado, estado_nuevo: e.data, usuario: miembro.userId });
  if (eH) console.error('historial propiedad', eH);
  if (e.data === 'Publicada') after(() => iniciarEstudio(i.data));
  revalidatePath('/panel', 'layout');
  return { ok: true, estado: e.data };
}

/** Cambia el estado de un comprador y lo anota en el historial. Solo el equipo. */
export async function cambiarEstadoComprador(id: unknown, estado: unknown): Promise<Resultado> {
  let miembro;
  try { miembro = await requerirEquipoAccion(); } catch { return { ok: false, error: 'Su sesión venció. Vuelva a entrar.' }; }
  const i = idComprador.safeParse(id);
  const e = z.enum(ESTADOS_COMPRADOR).safeParse(estado);
  if (!i.success || !e.success) return { ok: false, error: 'Dato inválido.' };

  const db = supabaseServidor();
  const { data: actual } = await db.from('compradores').select('estado').eq('id', i.data).maybeSingle();
  if (!actual) return { ok: false, error: 'No encontramos al comprador.' };
  if (actual.estado === e.data) return { ok: true, estado: e.data };

  const { error } = await db.from('compradores').update({ estado: e.data, estado_fecha: new Date().toISOString() }).eq('id', i.data);
  if (error) return { ok: false, error: 'No se pudo guardar el cambio.' };
  const { error: eH } = await db.from('historial').insert({ tipo: 'comprador', ref_id: i.data, estado_anterior: actual.estado, estado_nuevo: e.data, usuario: miembro.userId });
  if (eH) console.error('historial comprador', eH);
  revalidatePath('/panel', 'layout');
  return { ok: true, estado: e.data };
}
