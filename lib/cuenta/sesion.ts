import 'server-only';
import { cache } from 'react';
import { cookies } from 'next/headers';
import { supabaseSesion } from '@/lib/supabase/sesion';

export type Usuario = { id: string; correo: string; nombre: string; confirmado: boolean };

/**
 * Quien tiene sesión (de Google o del equipo), o null. Valida con Supabase; no se confía en la cookie sola.
 * Sin cookie de sesión no se hace ninguna consulta, así el catálogo no se vuelve más lento para los visitantes.
 */
export const usuarioActual = cache(async (): Promise<Usuario | null> => {
  const jar = await cookies();
  if (!jar.getAll().some((c) => c.name.startsWith('sb-'))) return null;
  try {
    const supabase = await supabaseSesion();
    const { data } = await supabase.auth.getUser();
    const u = data.user;
    if (!u) return null;
    const meta = (u.user_metadata ?? {}) as Record<string, unknown>;
    const correo = u.email ?? '';
    const nombre = String(meta.full_name ?? meta.name ?? correo.split('@')[0] ?? '').trim();
    return { id: u.id, correo, nombre, confirmado: !!u.email_confirmed_at };
  } catch {
    return null;
  }
});
