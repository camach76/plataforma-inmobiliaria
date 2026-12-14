import 'server-only';
import type { Comparable, Resultados, Sujeto } from '@/lib/estudio/tipos';
import { supabaseServidor } from '@/lib/supabase/servidor';

export type PanelEstudio = {
  id: string;
  fecha: string;
  actualizado: string;
  estado: string;
  creadoPor: string; // 'auto' o alguien del equipo
  propiedadId: string | null;
  titulo: string;
  tieneCorreoDueno: boolean;
  enviadoA: string | null;
  fechaEnvio: string | null;
  error: string | null;
  tienePdf: boolean;
  resultados: Resultados | null;
  comparables: Comparable[];
  sujeto: Sujeto | null;
};

type Fila = {
  id: string; propiedad_id: string | null; creado_por: string; estado: string; comparables: Comparable[] | null; resultados: Resultados | null;
  entrada: { sujeto: Sujeto | null } | null; pdf_path: string | null; enviado_a: string | null; fecha_envio: string | null; error: string | null;
  creado: string; actualizado: string;
};

async function conTitulos(filas: Fila[]): Promise<PanelEstudio[]> {
  const ids = [...new Set(filas.map((f) => f.propiedad_id).filter(Boolean))] as string[];
  const props = new Map<string, { tipo: string; zona: string; correo: string }>();
  if (ids.length) {
    const { data } = await supabaseServidor().from('propiedades').select('id, tipo, zona, propietario_correo').in('id', ids);
    for (const p of data ?? []) props.set(p.id, { tipo: p.tipo ?? 'Propiedad', zona: p.zona ?? '', correo: p.propietario_correo ?? '' });
  }
  return filas.map((f) => {
    const p = f.propiedad_id ? props.get(f.propiedad_id) : null;
    const s = f.entrada?.sujeto ?? null;
    return {
      id: f.id, fecha: f.creado, actualizado: f.actualizado, estado: f.estado, creadoPor: f.creado_por, propiedadId: f.propiedad_id,
      titulo: p ? `${p.tipo}${p.zona ? ` · ${p.zona}` : ''}` : s ? `${s.tipo} · ${s.zona} (estudio a mano)` : 'Comparación de propiedades (estudio a mano)',
      tieneCorreoDueno: !!p?.correo, enviadoA: f.enviado_a, fechaEnvio: f.fecha_envio, error: f.error, tienePdf: !!f.pdf_path,
      resultados: f.resultados, comparables: f.comparables ?? [], sujeto: s,
    };
  });
}

export async function datosEstudios(): Promise<PanelEstudio[] | null> {
  const { data, error } = await supabaseServidor().from('estudios_mercado').select('*').order('creado', { ascending: false }).limit(300);
  if (error) return null; // falta correr fase4_estudios.sql
  return conTitulos((data ?? []) as Fila[]);
}

export async function datosEstudio(id: string): Promise<PanelEstudio | null> {
  const { data } = await supabaseServidor().from('estudios_mercado').select('*').eq('id', id).maybeSingle();
  return data ? (await conTitulos([data as Fila]))[0] : null;
}

/** Cuántos esperan revisión del equipo. Si la tabla aún no existe, da 0. */
export async function contarEstudiosRevision(): Promise<number> {
  const { count, error } = await supabaseServidor().from('estudios_mercado').select('id', { count: 'exact', head: true }).eq('estado', 'revision');
  return error ? 0 : (count ?? 0);
}
