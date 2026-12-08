import 'server-only';
import { timingSafeEqual } from 'node:crypto';
import { supabaseServidor } from '@/lib/supabase/servidor';

export type PropiedadFotos = {
  id: string;
  estado: string;
  privado: boolean;
  nombre: string; // solo el primer nombre
  tipo: string;
  zona: string;
  fotos: number;
};

function iguales(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/** Devuelve la propiedad si el token coincide; si no, null (sin dar pistas de cuál falló). */
export async function propiedadConToken(id: string, token: string): Promise<PropiedadFotos | null> {
  if (!/^[A-Za-z0-9]{3,20}$/.test(id) || !/^[a-f0-9]{32}$/.test(token)) return null;
  const db = supabaseServidor();
  const { data } = await db
    .from('propiedades')
    .select('id, estado, privado, tipo, zona, token_fotos, respuestas')
    .eq('id', id)
    .maybeSingle();
  if (!data || !iguales(String(data.token_fotos), token)) return null;
  const { count } = await db.from('fotos').select('id', { count: 'exact', head: true }).eq('propiedad_id', id);
  const nombre = String((data.respuestas as Record<string, unknown>)?.['Nombre completo'] ?? '').split(' ')[0];
  return { id: data.id, estado: data.estado, privado: data.privado, nombre, tipo: data.tipo ?? '', zona: data.zona ?? '', fotos: count ?? 0 };
}
