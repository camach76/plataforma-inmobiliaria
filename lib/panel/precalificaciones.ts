import 'server-only';
import { cache } from 'react';
import { supabaseServidor } from '@/lib/supabase/servidor';

/** Datos de una solicitud para el equipo. El NIT y los ingresos solo llegan aquí (panel con sesión). */
export type PanelPrecal = {
  id: string;
  fecha: string;
  propiedadId: string;
  propiedad: string;
  banco: string;
  nombre: string;
  nit: string;
  ingresos: number;
  monedaIngresos: 'Q' | 'US$';
  telefono: string;
  correo: string;
  estado: string;
};

async function cargar(): Promise<PanelPrecal[]> {
  const db = supabaseServidor();
  const { data, error } = await db.from('precalificaciones').select('*').order('creado', { ascending: false });
  if (error) throw new Error('No se pudieron leer las precalificaciones: ' + error.message);
  const ids = [...new Set((data ?? []).map((r) => r.propiedad_id).filter(Boolean))] as string[];
  const props = new Map<string, string>();
  if (ids.length) {
    const { data: ps } = await db.from('propiedades').select('id, tipo, zona').in('id', ids);
    for (const p of ps ?? []) props.set(p.id, `${p.tipo ?? 'Propiedad'} · ${p.zona ?? ''}`);
  }
  return (data ?? []).map((r) => ({
    id: r.id, fecha: r.creado, propiedadId: r.propiedad_id ?? '', propiedad: props.get(r.propiedad_id) ?? '(propiedad eliminada)',
    banco: r.banco, nombre: r.nombre, nit: r.nit, ingresos: Number(r.ingresos), monedaIngresos: /US/.test(r.moneda_ingresos) ? 'US$' : 'Q',
    telefono: r.telefono, correo: r.correo, estado: r.estado,
  }));
}
export const datosPrecalificaciones = cache(cargar);

/** Cuántas están por atender ('nueva'). Si la tabla aún no existe (falta correr el SQL), da 0. */
export async function contarPrecalPendientes(): Promise<number> {
  const { count, error } = await supabaseServidor().from('precalificaciones').select('id', { count: 'exact', head: true }).eq('estado', 'nueva');
  return error ? 0 : (count ?? 0);
}
