'use server';

import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { googleDisponible } from '@/lib/cuenta/google';
import { rutaSegura } from '@/lib/cuenta/rutas';
import { supabaseSesion } from '@/lib/supabase/sesion';

/** Dirección de este sitio (localhost o el dominio de Vercel), para decirle a Google a dónde volver. */
async function origen(): Promise<string> {
  const h = await headers();
  const host = h.get('x-forwarded-host') ?? h.get('host');
  const proto = h.get('x-forwarded-proto') ?? (host?.startsWith('localhost') ? 'http' : 'https');
  return `${proto}://${host}`;
}

/**
 * Manda a la persona a Google. Si sale bien, redirige (esta función no vuelve).
 * Si Google todavía no está configurado, avisa con un texto en vez de romper.
 */
export async function entrarConGoogle(siguiente: unknown): Promise<{ error: string }> {
  if (!(await googleDisponible())) return { error: 'El acceso con Google estará disponible pronto.' };
  const destino = rutaSegura(siguiente);
  const supabase = await supabaseSesion();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: `${await origen()}/auth/callback?next=${encodeURIComponent(destino)}`, queryParams: { prompt: 'select_account' } },
  });
  if (error || !data.url) return { error: 'No pudimos abrir Google en este momento. Intente de nuevo en unos minutos.' };
  redirect(data.url);
}

/** Cierra la sesión de una cuenta de cliente o propietario. */
export async function salirCuenta(): Promise<void> {
  const supabase = await supabaseSesion();
  await supabase.auth.signOut();
  redirect('/');
}
