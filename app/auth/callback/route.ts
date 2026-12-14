import { NextResponse, type NextRequest } from 'next/server';
import { asegurarPerfil, vincularPropiedadesPorCorreo } from '@/lib/cuenta/perfil';
import { conResultadoLogin, rutaSegura } from '@/lib/cuenta/rutas';
import { supabaseSesion } from '@/lib/supabase/sesion';

export const dynamic = 'force-dynamic';

/** Aquí vuelve Google. Se cambia el código por la sesión, se crea el perfil y se enlazan las propiedades del mismo correo. */
export async function GET(request: NextRequest) {
  const h = request.headers;
  const host = h.get('x-forwarded-host') ?? h.get('host') ?? request.nextUrl.host;
  const proto = h.get('x-forwarded-proto') ?? request.nextUrl.protocol.replace(':', '');
  const base = `${proto}://${host}`;
  const sp = request.nextUrl.searchParams;
  const siguiente = rutaSegura(sp.get('next'));
  const ir = (resultado: 'ok' | 'error') => NextResponse.redirect(base + conResultadoLogin(siguiente, resultado));

  const code = sp.get('code');
  if (!code || sp.get('error')) return ir('error');

  try {
    const supabase = await supabaseSesion();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    const u = data?.user;
    if (error || !u) return ir('error');
    const meta = (u.user_metadata ?? {}) as Record<string, unknown>;
    const usuario = {
      id: u.id,
      correo: u.email ?? '',
      nombre: String(meta.full_name ?? meta.name ?? (u.email ?? '').split('@')[0] ?? '').trim(),
      confirmado: !!u.email_confirmed_at,
    };
    await asegurarPerfil(usuario).catch((e) => console.error('asegurarPerfil', e));
    await vincularPropiedadesPorCorreo(usuario).catch((e) => console.error('vincularPropiedadesPorCorreo', e));
    return ir('ok');
  } catch (e) {
    console.error('auth/callback', e);
    return ir('error');
  }
}
