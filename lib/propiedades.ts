import 'server-only';
import { supabaseServidor, urlFoto } from '@/lib/supabase/servidor';

import { type Fila, type PropiedadPublica, COLUMNAS, aPublica } from '@/lib/propiedades-publica';

export { COLUMNAS, aPublica, esPublicable, montosPublicos } from '@/lib/propiedades-publica';
export type { Fila, MontosPublicos, PropiedadPublica } from '@/lib/propiedades-publica';

export async function fotosDe(ids: string[]): Promise<Map<string, string[]>> {
  const mapa = new Map<string, string[]>();
  if (!ids.length) return mapa;
  const { data, error } = await supabaseServidor()
    .from('fotos')
    .select('propiedad_id, ruta, orden')
    .in('propiedad_id', ids)
    .order('orden', { ascending: true });
  if (error) throw new Error('No se pudieron leer las fotos: ' + error.message);
  for (const f of data ?? []) {
    const arr = mapa.get(f.propiedad_id) ?? [];
    arr.push(urlFoto(f.ruta));
    mapa.set(f.propiedad_id, arr);
  }
  return mapa;
}

/** Catálogo: solo Publicadas y no privadas. */
export async function listarPublicas(): Promise<PropiedadPublica[]> {
  const { data, error } = await supabaseServidor()
    .from('propiedades')
    .select(COLUMNAS)
    .eq('estado', 'Publicada')
    .eq('privado', false)
    .neq('visibilidad', 'exclusiva')
    .order('creado', { ascending: false });
  if (error) throw new Error('No se pudieron leer las propiedades: ' + error.message);
  const filas = (data ?? []) as Fila[];
  const fotos = await fotosDe(filas.map((f) => f.id));
  return filas.map((f) => aPublica(f, fotos.get(f.id) ?? []));
}

export async function obtenerPublica(id: string): Promise<PropiedadPublica | null> {
  if (!/^[A-Za-z0-9]{3,20}$/.test(id)) return null;
  const { data, error } = await supabaseServidor()
    .from('propiedades')
    .select(COLUMNAS)
    .eq('id', id)
    .eq('estado', 'Publicada')
    .eq('privado', false)
    .neq('visibilidad', 'exclusiva')
    .maybeSingle();
  if (error) throw new Error('No se pudo leer la propiedad: ' + error.message);
  if (!data) return null;
  const fotos = await fotosDe([id]);
  return aPublica(data as Fila, fotos.get(id) ?? []);
}

export { tituloDe, precioTexto } from '@/lib/propiedades-texto';
