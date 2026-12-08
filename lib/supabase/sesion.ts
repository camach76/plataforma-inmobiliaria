import 'server-only';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

/** Cliente de Supabase Auth ligado a las cookies de la sesión del equipo (solo para iniciar/cerrar sesión y saber quién es). */
export async function supabaseSesion() {
  const jar = await cookies();
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (lista) => {
        try {
          lista.forEach(({ name, value, options }) => jar.set(name, value, options));
        } catch {
          // Desde un Server Component no se pueden escribir cookies; el proxy ya las renueva.
        }
      },
    },
  });
}
