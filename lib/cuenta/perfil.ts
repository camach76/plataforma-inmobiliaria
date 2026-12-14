import 'server-only';
import { supabaseServidor } from '@/lib/supabase/servidor';
import type { Usuario } from '@/lib/cuenta/sesion';
import { escaparLike } from '@/lib/cuenta/rutas';

export type Perfil = { id: string; nombre: string; correo: string; telefono: string; rol: string };

export async function leerPerfil(id: string): Promise<Perfil | null> {
  const { data } = await supabaseServidor().from('perfiles').select('id, nombre, correo, telefono, rol').eq('id', id).maybeSingle();
  if (!data) return null;
  return { id: data.id, nombre: data.nombre ?? '', correo: data.correo ?? '', telefono: data.telefono ?? '', rol: data.rol };
}

/** Crea el perfil la primera vez. Nunca cambia el rol de uno que ya existe. */
export async function asegurarPerfil(u: Usuario): Promise<void> {
  const db = supabaseServidor();
  const ya = await leerPerfil(u.id);
  if (!ya) {
    await db.from('perfiles').insert({ id: u.id, nombre: u.nombre, correo: u.correo, rol: 'cliente' });
  } else if (!ya.nombre || !ya.correo) {
    await db.from('perfiles').update({ nombre: ya.nombre || u.nombre, correo: ya.correo || u.correo }).eq('id', u.id);
  }
}

/**
 * Enlaza a esta cuenta las propiedades que se registraron antes con el mismo correo y aún no tienen dueño.
 * Solo si Google confirmó que el correo es de esa persona.
 */
export async function vincularPropiedadesPorCorreo(u: Usuario): Promise<number> {
  if (!u.confirmado || !u.correo) return 0;
  const db = supabaseServidor();
  const correo = u.correo.trim().toLowerCase();
  const { data } = await db.from('propiedades').select('id, propietario_correo').is('propietario_id', null).ilike('propietario_correo', escaparLike(correo));
  const ids = (data ?? []).filter((p) => String(p.propietario_correo ?? '').trim().toLowerCase() === correo).map((p) => p.id as string);
  if (!ids.length) return 0;
  const { data: hechas } = await db.from('propiedades')
    .update({ propietario_id: u.id, propietario_correo_google: u.correo })
    .in('id', ids).is('propietario_id', null).select('id');
  return hechas?.length ?? 0;
}
