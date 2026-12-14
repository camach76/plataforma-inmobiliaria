import 'server-only';
import { supabaseServidor } from '@/lib/supabase/servidor';
import type { OpcionFin } from '@/lib/financiamiento-reglas';

const COLUMNAS = 'id, orden, entidad, producto, tasa_q, tasa_usd, tipo_cuota, plazo_max_anios, enganche_min_pct, incluye_seguros, aplica_a, nota, fuente_url, verificado, activo';

export type OpcionAdmin = OpcionFin & { orden: number; activo: boolean };

type Fila = {
  id: number; orden: number; entidad: string; producto: string; tasa_q: number | null; tasa_usd: number | null;
  tipo_cuota: 'fija' | 'decreciente'; plazo_max_anios: number; enganche_min_pct: number; incluye_seguros: boolean;
  aplica_a: string[]; nota: string | null; fuente_url: string | null; verificado: string; activo: boolean;
};

const aOpcion = (f: Fila): OpcionAdmin => ({
  id: f.id, orden: f.orden, entidad: f.entidad, producto: f.producto,
  tasaQ: f.tasa_q == null ? null : Number(f.tasa_q), tasaUsd: f.tasa_usd == null ? null : Number(f.tasa_usd),
  tipoCuota: f.tipo_cuota, plazoMaxAnios: f.plazo_max_anios, enganchePct: Number(f.enganche_min_pct),
  incluyeSeguros: f.incluye_seguros, aplicaA: f.aplica_a ?? [], nota: f.nota, fuenteUrl: f.fuente_url,
  verificado: String(f.verificado).slice(0, 10), activo: f.activo,
});

/** Opciones activas, en su orden, para el cotizador público. */
export async function opcionesActivas(): Promise<OpcionFin[]> {
  const { data, error } = await supabaseServidor().from('opciones_financiamiento').select(COLUMNAS).eq('activo', true).order('orden');
  if (error) throw new Error('No se pudo leer el financiamiento: ' + error.message);
  return (data as Fila[]).map(aOpcion).map((o) => ({ id: o.id, entidad: o.entidad, producto: o.producto, tasaQ: o.tasaQ, tasaUsd: o.tasaUsd,
    tipoCuota: o.tipoCuota, plazoMaxAnios: o.plazoMaxAnios, enganchePct: o.enganchePct, incluyeSeguros: o.incluyeSeguros,
    aplicaA: o.aplicaA, nota: o.nota, fuenteUrl: o.fuenteUrl, verificado: o.verificado }));
}

/** Todas (activas o no), para el panel. */
export async function opcionesTodas(): Promise<OpcionAdmin[]> {
  const { data, error } = await supabaseServidor().from('opciones_financiamiento').select(COLUMNAS).order('orden');
  if (error) throw new Error('No se pudo leer el financiamiento: ' + error.message);
  return (data as Fila[]).map(aOpcion);
}

/** Bancos que aparecen en el formulario del propietario (¿con qué banco tiene la hipoteca?). Sale de la misma tabla del panel. */
export async function bancosParaFormulario(): Promise<string[]> {
  const { data, error } = await supabaseServidor().from('opciones_financiamiento').select('entidad, orden').eq('activo', true).order('orden');
  if (error) throw new Error('No se pudieron leer los bancos: ' + error.message);
  const vistos = new Set<string>();
  for (const f of data ?? []) {
    const e = String(f.entidad).trim();
    if (e && !/^promedio/i.test(e)) vistos.add(e); // "Promedio del sistema bancario" no es un banco
  }
  return [...vistos];
}
