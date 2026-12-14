'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { esPublicable } from '@/lib/propiedades-publica';
import { requerirEquipoAccion } from '@/lib/panel/auth';
import { ESTADOS_PRECAL, esquemaPrecalificacion } from '@/lib/precalificacion';
import { supabaseServidor } from '@/lib/supabase/servidor';

export type RespuestaPrecalificacion = { ok: true } | { ok: false; error: string; campos?: string[] };

/**
 * Guarda una solicitud de precalificación del público. Solo INSERTA: no devuelve nada de lo guardado
 * (el NIT y los ingresos nunca salen de aquí).
 */
export async function registrarPrecalificacion(entrada: unknown): Promise<RespuestaPrecalificacion> {
  const r = esquemaPrecalificacion.safeParse(entrada);
  if (!r.success) {
    const campos = [...new Set(r.error.issues.map((i) => String(i.path[0] ?? '')).filter(Boolean))];
    return { ok: false, error: 'Revise los datos marcados.', campos };
  }
  const d = r.data;
  try {
    const db = supabaseServidor();
    const { data: prop } = await db.from('propiedades').select('id, estado, privado, visibilidad').eq('id', d.propiedadId).maybeSingle();
    if (!prop || !esPublicable(prop)) return { ok: false, error: 'No encontramos esa propiedad.' };

    // Freno sencillo: no más de 3 solicitudes por teléfono y propiedad en una hora
    const hace1h = new Date(Date.now() - 3600e3).toISOString();
    const { count } = await db.from('precalificaciones').select('id', { count: 'exact', head: true })
      .eq('propiedad_id', d.propiedadId).eq('telefono', d.telefono).gte('creado', hace1h);
    if ((count ?? 0) >= 3) return { ok: false, error: 'Ya recibimos su solicitud. Ekaterina le contactará pronto.' };

    const { error } = await db.from('precalificaciones').insert({
      propiedad_id: d.propiedadId, banco: d.banco, nombre: d.nombre, nit: d.nit, ingresos: d.ingresos,
      moneda_ingresos: d.monedaIngresos, telefono: d.telefono, correo: d.correo, autoriza_compartir: true, estado: 'nueva',
    });
    if (error) throw error;
    // Para el panel del propietario: solo cuenta que hubo una precalificación, nunca los datos de quien la hizo
    await db.from('eventos_propiedad').insert({ propiedad_id: d.propiedadId, tipo: 'precalificacion' }).then(() => undefined, () => undefined);
    revalidatePath('/panel', 'layout');
    return { ok: true };
  } catch (e) {
    console.error('registrarPrecalificacion', e);
    return { ok: false, error: 'No pudimos guardar su solicitud en este momento. Intente de nuevo en unos minutos.' };
  }
}

/** Cambia el estado de una precalificación. Solo el equipo. */
export async function cambiarEstadoPrecalificacion(id: unknown, estado: unknown): Promise<{ ok: true; estado: string } | { ok: false; error: string }> {
  try { await requerirEquipoAccion(); } catch { return { ok: false, error: 'Su sesión venció. Vuelva a entrar.' }; }
  const i = z.uuid().safeParse(id);
  const e = z.enum(ESTADOS_PRECAL).safeParse(estado);
  if (!i.success || !e.success) return { ok: false, error: 'Dato inválido.' };
  const { error } = await supabaseServidor().from('precalificaciones').update({ estado: e.data, estado_fecha: new Date().toISOString() }).eq('id', i.data);
  if (error) return { ok: false, error: 'No se pudo guardar el cambio.' };
  revalidatePath('/panel', 'layout');
  return { ok: true, estado: e.data };
}

/** Marca una propiedad nueva como revisada por el equipo. */
export async function marcarPropiedadRevisada(id: unknown): Promise<{ ok: boolean; error?: string }> {
  try { await requerirEquipoAccion(); } catch { return { ok: false, error: 'Su sesión venció. Vuelva a entrar.' }; }
  const i = z.string().regex(/^[A-Za-z0-9]{3,20}$/).safeParse(id);
  if (!i.success) return { ok: false, error: 'Dato inválido.' };
  const { error } = await supabaseServidor().from('propiedades').update({ revisada: true }).eq('id', i.data);
  if (error) return { ok: false, error: 'No se pudo guardar el cambio.' };
  revalidatePath('/panel', 'layout');
  return { ok: true };
}
