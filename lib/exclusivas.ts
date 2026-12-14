import 'server-only';
import { fotosDe } from '@/lib/propiedades';
import { COLUMNAS_EXCLUSIVA, type FilaExclusiva, type TarjetaExclusiva, aTarjetaExclusiva } from '@/lib/exclusivas-publico';
import { supabaseServidor } from '@/lib/supabase/servidor';

const ESTADOS_VISIBLES = ['Esperando fotos', 'Publicada']; // las pausadas, vendidas o retiradas ya no se ofrecen

/**
 * Exclusivas con al menos una foto. SOLO debe llamarse con sesión iniciada (lo exige la página y la acción).
 * Devuelve únicamente los campos seguros (ver lib/exclusivas-publico.ts).
 */
export async function listarExclusivas(): Promise<TarjetaExclusiva[]> {
  const { data, error } = await supabaseServidor()
    .from('propiedades')
    .select(COLUMNAS_EXCLUSIVA)
    .eq('visibilidad', 'exclusiva')
    .in('estado', ESTADOS_VISIBLES)
    .order('creado', { ascending: false });
  if (error) throw new Error('No se pudieron leer las exclusivas: ' + error.message);
  const filas = (data ?? []) as unknown as FilaExclusiva[];
  const fotos = await fotosDe(filas.map((f) => f.id));
  return filas.filter((f) => (fotos.get(f.id) ?? []).length > 0).map((f) => aTarjetaExclusiva(f, fotos.get(f.id)![0]));
}
