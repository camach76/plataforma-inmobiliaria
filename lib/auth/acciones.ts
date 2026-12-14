'use server';

import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { MAX_CONTRASENA, MIN_CONTRASENA, revisarContrasenas } from '@/lib/auth/enlace';
import { supabaseServidor } from '@/lib/supabase/servidor';
import { supabaseSesion } from '@/lib/supabase/sesion';

const tipoZ = z.enum(['invite', 'recovery']);
const enlaceZ = z.discriminatedUnion('via', [
  z.object({ via: z.literal('tokens'), accessToken: z.string().min(20).max(4000), refreshToken: z.string().min(5).max(500), tipo: tipoZ }),
  z.object({ via: z.literal('code'), code: z.string().min(5).max(500) }),
  z.object({ via: z.literal('hash'), tokenHash: z.string().min(5).max(500), tipo: tipoZ }),
]);

const VENCIDO = 'El enlace venció o ya se usó. Pida uno nuevo con «¿Olvidó su contraseña?» en la entrada del equipo.';

/** Abre la sesión con el enlace de invitación o recuperación (queda en cookies) y dice de quién es. */
export async function canjearEnlace(entrada: unknown): Promise<{ ok: true; correo: string } | { ok: false; error: string }> {
  const v = enlaceZ.safeParse(entrada);
  if (!v.success) return { ok: false, error: VENCIDO };
  const e = v.data;
  try {
    const supabase = await supabaseSesion();
    const r = e.via === 'tokens' ? await supabase.auth.setSession({ access_token: e.accessToken, refresh_token: e.refreshToken })
      : e.via === 'code' ? await supabase.auth.exchangeCodeForSession(e.code)
        : await supabase.auth.verifyOtp({ token_hash: e.tokenHash, type: e.tipo });
    if (r.error) return { ok: false, error: VENCIDO };
    const { data } = await supabase.auth.getUser(); // se valida con Supabase, no se confía en lo que trajo el enlace
    if (!data.user?.email) return { ok: false, error: VENCIDO };
    return { ok: true, correo: data.user.email };
  } catch (err) {
    console.error('canjearEnlace', err);
    return { ok: false, error: VENCIDO };
  }
}

/**
 * Guarda la contraseña nueva. Después entra con ella (así la sesión es de contraseña, la única que abre /panel)
 * y manda al panel si la persona está en el equipo.
 */
export async function definirContrasena(a: unknown, b: unknown): Promise<{ error: string }> {
  const p1 = z.string().min(1).max(MAX_CONTRASENA + 50).safeParse(a);
  const p2 = z.string().max(MAX_CONTRASENA + 50).safeParse(b);
  if (!p1.success || !p2.success) return { error: `La contraseña debe tener al menos ${MIN_CONTRASENA} caracteres.` };
  const problema = revisarContrasenas(p1.data, p2.data);
  if (problema) return { error: problema };

  const supabase = await supabaseSesion();
  const { data } = await supabase.auth.getUser();
  const user = data.user;
  if (!user?.email) return { error: 'Su sesión venció. Abra de nuevo el enlace del correo, o pida uno nuevo.' };

  const { error } = await supabase.auth.updateUser({ password: p1.data });
  if (error) {
    console.error('definirContrasena', error.message);
    return { error: /same|different/i.test(error.message) ? 'La contraseña nueva debe ser distinta de la anterior.' : 'No pudimos guardar la contraseña. Intente de nuevo o pida un enlace nuevo.' };
  }
  // El enlace abre una sesión "de enlace"; el panel solo acepta sesiones abiertas con contraseña
  const { error: eEntrada } = await supabase.auth.signInWithPassword({ email: user.email, password: p1.data });
  if (eEntrada) redirect('/login');
  const { data: fila } = await supabaseServidor().from('equipo').select('user_id').eq('user_id', user.id).maybeSingle();
  redirect(fila ? '/panel' : '/mi-cuenta');
}

/** "¿Olvidó su contraseña?": manda el correo de recuperación. Responde igual exista o no la cuenta (no se revela quién es del equipo). */
export async function pedirRecuperacion(correo: unknown): Promise<{ ok: true } | { ok: false; error: string }> {
  const c = z.string().trim().max(200).pipe(z.email()).safeParse(correo);
  if (!c.success) return { ok: false, error: 'Escriba su correo, por ejemplo nombre@correo.com.' };
  try {
    const h = await headers();
    const host = h.get('x-forwarded-host') ?? h.get('host');
    const proto = h.get('x-forwarded-proto') ?? (host?.startsWith('localhost') ? 'http' : 'https');
    // Flujo "implicit": el enlace funciona aunque se abra en otro aparato o navegador
    const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
      auth: { persistSession: false, autoRefreshToken: false, flowType: 'implicit' },
    });
    const { error } = await supabase.auth.resetPasswordForEmail(c.data, { redirectTo: `${proto}://${host}/auth/nueva-contrasena` });
    if (error) console.error('pedirRecuperacion', error.message);
  } catch (e) {
    console.error('pedirRecuperacion', e);
  }
  return { ok: true };
}
