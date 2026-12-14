import 'server-only';
import { supabaseServidor } from '@/lib/supabase/servidor';

export type PanelSolicitud = {
  id: string;
  fecha: string;
  estado: string;
  cliente: string;
  telefono: string;
  correo: string;
  propiedadId: string;
  propiedad: string;
};

/** Solicitudes "Me interesa" de las exclusivas, con los datos del cliente. Solo para el panel (con sesión del equipo). */
export async function datosSolicitudesExclusivas(): Promise<PanelSolicitud[]> {
  const db = supabaseServidor();
  const { data, error } = await db.from('solicitudes_exclusivas').select('id, usuario_id, propiedad_id, estado, fecha').order('fecha', { ascending: false });
  if (error) throw new Error('No se pudieron leer las solicitudes: ' + error.message);
  const filas = data ?? [];
  const usuarios = [...new Set(filas.map((f) => f.usuario_id as string))];
  const props = [...new Set(filas.map((f) => f.propiedad_id as string))];
  const [pf, pr] = await Promise.all([
    usuarios.length ? db.from('perfiles').select('id, nombre, correo, telefono').in('id', usuarios) : Promise.resolve({ data: [] }),
    props.length ? db.from('propiedades').select('id, tipo, zona').in('id', props) : Promise.resolve({ data: [] }),
  ]);
  const perfiles = new Map((pf.data ?? []).map((p) => [p.id as string, p]));
  const propiedades = new Map((pr.data ?? []).map((p) => [p.id as string, p]));
  return filas.map((f) => {
    const pe = perfiles.get(f.usuario_id);
    const p = propiedades.get(f.propiedad_id);
    return {
      id: f.id, fecha: f.fecha, estado: f.estado,
      cliente: pe?.nombre || pe?.correo || '(sin nombre)', telefono: pe?.telefono ?? '', correo: pe?.correo ?? '',
      propiedadId: f.propiedad_id, propiedad: p ? `${p.tipo ?? 'Propiedad'} · ${p.zona ?? ''}` : '(propiedad eliminada)',
    };
  });
}

export async function contarSolicitudesNuevas(): Promise<number> {
  const { count, error } = await supabaseServidor().from('solicitudes_exclusivas').select('id', { count: 'exact', head: true }).eq('estado', 'nueva');
  return error ? 0 : (count ?? 0);
}
