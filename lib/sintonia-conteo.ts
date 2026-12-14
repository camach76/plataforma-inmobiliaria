import 'server-only';
import { unstable_cache } from 'next/cache';
import { type Respuestas } from '@/lib/sintonia';
import { contarSintonias } from '@/lib/sintonia/conteo';
import { supabaseServidor } from '@/lib/supabase/servidor';
import { compradorActivo } from '@/lib/panel/tipos';
import { obtenerTipoCambio } from '@/lib/tipo-cambio';

/**
 * Cuenta, por propiedad publicada, los compradores activos con Sintonía >= 75.
 * Solo devuelve números (nunca nombres ni datos). Se guarda en caché 5 minutos.
 */
async function calcular(): Promise<Record<string, number>> {
  const db = supabaseServidor();
  const [pr, co] = await Promise.all([
    db.from('propiedades').select('id, respuestas').eq('estado', 'Publicada').eq('privado', false).neq('visibilidad', 'exclusiva'),
    db.from('compradores').select('estado, respuestas'),
  ]);
  if (pr.error || co.error) return {};
  const compradores = (co.data ?? []).filter(compradorActivo);
  const tc = (await obtenerTipoCambio()).valor;
  return contarSintonias(compradores.map((c) => c.respuestas as Respuestas), (pr.data ?? []).map((p) => ({ id: p.id, respuestas: p.respuestas as Respuestas })), tc);
}

const conCache = unstable_cache(calcular, ['conteo-sintonia'], { revalidate: 300 });

/** Mapa id → número de compradores en sintonía (solo propiedades con 2 o más). Falla en silencio. */
export async function conteoSintonia(): Promise<Record<string, number>> {
  try {
    return await conCache();
  } catch {
    return {};
  }
}
