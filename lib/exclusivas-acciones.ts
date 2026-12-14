'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { soloDigitos, esTelefonoGT } from '@/lib/campos';
import { ESTADOS_SOLICITUD } from '@/lib/exclusivas-publico';
import { asegurarPerfil, leerPerfil } from '@/lib/cuenta/perfil';
import { usuarioActual } from '@/lib/cuenta/sesion';
import { requerirEquipoAccion } from '@/lib/panel/auth';
import { supabaseServidor } from '@/lib/supabase/servidor';



export type RespuestaSolicitud = { ok: true; yaExistia: boolean } | { ok: false; error: string; pedirTelefono?: boolean };

const esquema = z.object({
  propiedadId: z.string().regex(/^[A-Za-z0-9]{3,20}$/),
  telefono: z.string().max(30).optional(),
});

/** "Me interesa" en una exclusiva. Pide sesión y, si el perfil no tiene teléfono, un teléfono de 8 dígitos. */
export async function solicitarExclusiva(entrada: unknown): Promise<RespuestaSolicitud> {
  const v = esquema.safeParse(entrada);
  if (!v.success) return { ok: false, error: 'No encontramos esa propiedad.' };
  const yo = await usuarioActual();
  if (!yo) return { ok: false, error: 'Entre con su cuenta de Google para continuar.' };

  try {
    const db = supabaseServidor();
    const { data: p } = await db.from('propiedades').select('id, visibilidad, estado').eq('id', v.data.propiedadId).maybeSingle();
    if (!p || p.visibilidad !== 'exclusiva' || !['Esperando fotos', 'Publicada'].includes(p.estado)) {
      return { ok: false, error: 'Esta propiedad ya no está disponible.' };
    }

    await asegurarPerfil(yo);
    const perfil = await leerPerfil(yo.id);
    let telefono = perfil?.telefono ?? '';
    if (!esTelefonoGT(telefono)) {
      const nuevo = soloDigitos(v.data.telefono ?? '');
      if (!esTelefonoGT(nuevo)) return { ok: false, error: 'Escriba su teléfono de 8 dígitos (sin el +502).', pedirTelefono: true };
      telefono = nuevo;
      await db.from('perfiles').update({ telefono }).eq('id', yo.id);
    }

    const { data: previas } = await db.from('solicitudes_exclusivas').select('id').eq('usuario_id', yo.id).eq('propiedad_id', p.id).in('estado', ['nueva', 'contactado']).limit(1);
    if (previas?.length) return { ok: true, yaExistia: true };

    const { error } = await db.from('solicitudes_exclusivas').insert({ usuario_id: yo.id, propiedad_id: p.id, mensaje: 'Me interesa', estado: 'nueva' });
    if (error) throw error;
    revalidatePath('/panel', 'layout');
    return { ok: true, yaExistia: false };
  } catch (e) {
    console.error('solicitarExclusiva', e);
    return { ok: false, error: 'No pudimos guardar su solicitud en este momento. Intente de nuevo en unos minutos.' };
  }
}

/** Cambia el estado de una solicitud. Solo el equipo. */
export async function cambiarEstadoSolicitud(id: unknown, estado: unknown): Promise<{ ok: true; estado: string } | { ok: false; error: string }> {
  try { await requerirEquipoAccion(); } catch { return { ok: false, error: 'Su sesión venció. Vuelva a entrar.' }; }
  const i = z.uuid().safeParse(id);
  const e = z.enum(ESTADOS_SOLICITUD).safeParse(estado);
  if (!i.success || !e.success) return { ok: false, error: 'Dato inválido.' };
  const { error } = await supabaseServidor().from('solicitudes_exclusivas').update({ estado: e.data, estado_fecha: new Date().toISOString() }).eq('id', i.data);
  if (error) return { ok: false, error: 'No se pudo guardar el cambio.' };
  revalidatePath('/panel', 'layout');
  return { ok: true, estado: e.data };
}
