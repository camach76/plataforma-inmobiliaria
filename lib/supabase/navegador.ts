import { createClient } from '@supabase/supabase-js';

/**
 * Cliente del navegador: SOLO se usa para subir fotos con URLs firmadas que crea el servidor.
 * Nunca consulta tablas (las tablas tienen RLS sin políticas públicas).
 */
export function supabaseNavegador() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
