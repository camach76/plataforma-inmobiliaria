import 'server-only';
import { createClient } from '@supabase/supabase-js';

/**
 * Cliente de Supabase con la llave de servicio. Solo existe en el servidor:
 * el navegador nunca consulta las tablas directo.
 */
export function supabaseServidor() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const llave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !llave) {
    throw new Error('Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en .env.local');
  }
  return createClient(url, llave, { auth: { persistSession: false, autoRefreshToken: false } });
}

export function urlFoto(ruta: string): string {
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/fotos/${ruta}`;
}
