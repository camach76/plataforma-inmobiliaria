import 'server-only';
import { redirect } from 'next/navigation';
import { supabaseServidor } from '@/lib/supabase/servidor';
import { supabaseSesion } from '@/lib/supabase/sesion';
import { esSesionConContrasena } from '@/lib/panel/sesion-equipo';

export type MiembroEquipo = { userId: string; nombre: string; rol: 'admin' | 'asesor'; correo: string };

/** Devuelve al miembro del equipo con sesión válida, o null. No redirige. */
export async function miembroActual(): Promise<MiembroEquipo | null> {
  const supabase = await supabaseSesion();
  const { data } = await supabase.auth.getUser(); // valida el token con Supabase (no se confía en la cookie sola)
  const user = data.user;
  if (!user) return null;
  // Una cuenta de Google NUNCA entra al panel, aunque su correo sea el de alguien del equipo
  const { data: sesion } = await supabase.auth.getSession();
  if (!esSesionConContrasena(user, sesion.session?.access_token)) return null;
  const { data: fila } = await supabaseServidor().from('equipo').select('nombre, rol').eq('user_id', user.id).maybeSingle();
  if (!fila) return null;
  return { userId: user.id, nombre: fila.nombre, rol: fila.rol, correo: user.email ?? '' };
}

/** Para páginas del panel: si no es del equipo, manda al login. */
export async function requerirEquipo(): Promise<MiembroEquipo> {
  const m = await miembroActual();
  if (!m) redirect('/login');
  return m;
}

/** Para acciones del servidor: lanza error si no es del equipo. */
export async function requerirEquipoAccion(): Promise<MiembroEquipo> {
  const m = await miembroActual();
  if (!m) throw new Error('No autorizado');
  return m;
}
