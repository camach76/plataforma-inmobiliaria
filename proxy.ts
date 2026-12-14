import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { esSesionConContrasena } from '@/lib/panel/sesion-equipo';

/**
 * 1) Renueva la sesión (el token dura una hora) para que "Mi cuenta" no se cierre sola.
 * 2) Primera barrera del panel: /panel pide sesión abierta con CORREO Y CONTRASEÑA. Una cuenta de Google nunca pasa.
 *    La segunda barrera (que exista en la tabla "equipo") está en el diseño de /panel y en cada acción (lib/panel/auth.ts).
 */
export async function proxy(request: NextRequest) {
  const esPanel = request.nextUrl.pathname === '/panel' || request.nextUrl.pathname.startsWith('/panel/');
  const haySesion = request.cookies.getAll().some((c) => c.name.startsWith('sb-'));
  if (!haySesion && !esPanel) return NextResponse.next(); // visitante normal: nada que renovar

  let respuesta = NextResponse.next({ request });
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (lista) => {
        lista.forEach(({ name, value }) => request.cookies.set(name, value));
        respuesta = NextResponse.next({ request });
        lista.forEach(({ name, value, options }) => respuesta.cookies.set(name, value, options));
      },
    },
  });

  const { data } = await supabase.auth.getUser();
  if (esPanel) {
    let permitido = false;
    if (data.user) {
      const { data: s } = await supabase.auth.getSession();
      permitido = esSesionConContrasena(data.user, s.session?.access_token);
    }
    if (!permitido) {
      const destino = request.nextUrl.clone();
      destino.pathname = '/login';
      destino.search = '';
      return NextResponse.redirect(destino);
    }
  }
  return respuesta;
}

export const config = { matcher: ['/((?!_next/static|_next/image|brand|.*\\..*).*)'] };
