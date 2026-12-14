import 'server-only';
import { fotosDe } from '@/lib/propiedades';
import { type ResumenEventos, estadoParaDueno, resumirEventos } from '@/lib/cuenta/eventos-puro';
import { esPublicable } from '@/lib/propiedades-publica';
import { supabaseServidor } from '@/lib/supabase/servidor';

export type PropiedadDeCuenta = {
  id: string;
  tipo: string;
  zona: string;
  estado: string; // como lo ve el dueño
  publica: boolean; // tiene ficha en el catálogo
  foto: string | null;
  tokenFotos: string;
  resumen: ResumenEventos;
  estudio: 'listo' | 'preparando' | 'revision' | 'ninguno'; // estudio de mercado, como lo ve el dueño
};

export type DatosCuenta = { propiedades: PropiedadDeCuenta[]; eventosDisponibles: boolean };

/**
 * Las propiedades de UNA cuenta, con sus conteos. El filtro por propietario_id va en la consulta:
 * nadie ve las de otra cuenta. Solo se leen conteos; los datos de quienes visitaron o precalificaron nunca llegan aquí.
 */
export async function cargarCuenta(userId: string): Promise<DatosCuenta> {
  const db = supabaseServidor();
  const { data, error } = await db
    .from('propiedades')
    .select('id, estado, privado, visibilidad, tipo, zona, token_fotos, creado')
    .eq('propietario_id', userId)
    .order('creado', { ascending: false });
  if (error) throw new Error('No se pudieron leer sus propiedades: ' + error.message);
  const filas = data ?? [];
  const ids = filas.map((f) => f.id as string);
  const fotos = await fotosDe(ids);

  let eventos: { propiedad_id: string; tipo: string; fecha: string }[] = [];
  let eventosDisponibles = true;
  if (ids.length) {
    const r = await db.from('eventos_propiedad').select('propiedad_id, tipo, fecha').in('propiedad_id', ids).limit(100000);
    if (r.error) eventosDisponibles = false; // falta correr fase3_cuentas.sql
    else eventos = r.data ?? [];
  }
  const resumen = resumirEventos(eventos, ids, Date.now());

  // Estudio de mercado más reciente de cada propiedad (si falta correr fase4_estudios.sql, queda 'ninguno')
  const estudios = new Map<string, string>();
  if (ids.length) {
    const r = await db.from('estudios_mercado').select('propiedad_id, estado, creado').in('propiedad_id', ids).order('creado', { ascending: false });
    for (const e of r.data ?? []) if (!estudios.has(e.propiedad_id)) estudios.set(e.propiedad_id, e.estado);
  }
  const estadoEstudio = (id: string, exclusiva: boolean): PropiedadDeCuenta['estudio'] => {
    const e = estudios.get(id);
    if (!e) return 'ninguno';
    if (e === 'listo' || e === 'enviado') return 'listo';
    return e === 'revision' && exclusiva ? 'revision' : 'preparando';
  };

  return {
    eventosDisponibles,
    propiedades: filas.map((f) => ({
      id: f.id,
      tipo: f.tipo ?? 'Propiedad',
      zona: f.zona ?? '',
      estado: estadoParaDueno(f),
      publica: esPublicable(f),
      foto: fotos.get(f.id)?.[0] ?? null,
      tokenFotos: f.token_fotos,
      resumen: resumen[f.id],
      estudio: estadoEstudio(f.id, f.visibilidad === 'exclusiva'),
    })),
  };
}
