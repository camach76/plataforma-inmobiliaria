// Cálculo puro del estudio de mercado (sin llamadas externas). Todo se prueba en tests/fase4-estudio.test.ts.
import { varasAM2 } from '@/lib/campos';
import type { Comparable, MonedaEstudio, Resultados, Sujeto } from '@/lib/estudio/tipos';

export const MIN_COMPARABLES = 3;
export const NOTA_POCOS = 'Pocos comparables, revisar a mano';
export const TOLERANCIA_M2_PROPIAS = 0.3; // ±30 %
export const TOLERANCIA_M2_WEB = 0.4;

/* ---------------- Conversiones ---------------- */

/** Pasa un monto de una moneda a otra con el tipo de cambio (quetzales por dólar). */
export function convertirMonto(valor: number, de: MonedaEstudio, a: MonedaEstudio, tc: number): number {
  if (de === a) return valor;
  return de === 'US$' ? valor * tc : valor / tc;
}

/** Metros cuadrados reales: si el anuncio los da en varas², se convierten (1 vara² = 0.6987 m²). */
export function aM2(valor: number, unidad: unknown): number {
  return /vara/i.test(String(unidad ?? '')) ? varasAM2(valor) : valor;
}

export function monedaDeTexto(x: unknown): MonedaEstudio | null {
  const s = String(x ?? '').toLowerCase();
  if (/us|\$|d[oó]lar/.test(s) && !/^q\b/.test(s)) return 'US$';
  if (/^q|gtq|quetzal/.test(s)) return 'Q';
  return null;
}

/* ---------------- Estadística ---------------- */

export const promedio = (xs: number[]): number | null => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

/** Percentil con interpolación lineal (p entre 0 y 100). */
export function percentil(xs: number[], p: number): number | null {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  if (s.length === 1) return s[0];
  const pos = (Math.min(100, Math.max(0, p)) / 100) * (s.length - 1);
  const i = Math.floor(pos);
  const f = pos - i;
  return i + 1 < s.length ? s[i] + (s[i + 1] - s[i]) * f : s[i];
}
export const medianaDe = (xs: number[]): number | null => percentil(xs, 50);

const redondear = (x: number, paso: number) => Math.round(x / paso) * paso;

/* ---------------- Comparables ---------------- */

export type CrudoComparable = {
  origen: 'propia' | 'web';
  portal: string;
  url?: string | null;
  tipo: string;
  zona: string;
  m2: number | null | undefined;
  unidadM2?: unknown; // 'varas²' si viene en varas
  dormitorios?: number | null;
  precio: number | null | undefined;
  moneda: unknown;
  fechaPublicacion?: string | null; // ISO o AAAA-MM-DD
};

/** Días desde la publicación; null si no hay fecha, no se entiende o es del futuro. */
export function diasPublicada(fecha: string | null | undefined, ahora: number): number | null {
  if (!fecha) return null;
  const t = new Date(fecha).getTime();
  if (!Number.isFinite(t) || t > ahora) return null;
  const d = Math.floor((ahora - t) / 86400000);
  return d > 3650 ? null : d;
}

/**
 * Deja un comparable listo: m² reales, precio y precio por m² en la moneda del estudio.
 * Devuelve null (se descarta) si falta el precio o los m², o si no se entiende la moneda.
 */
export function normalizarComparable(c: CrudoComparable, monedaEstudio: MonedaEstudio, tc: number, ahora: number): Comparable | null {
  const m = monedaDeTexto(c.moneda);
  if (!m) return null;
  if (typeof c.precio !== 'number' || !Number.isFinite(c.precio) || c.precio <= 0) return null;
  if (typeof c.m2 !== 'number' || !Number.isFinite(c.m2) || c.m2 <= 0) return null;
  const m2 = Math.round(aM2(c.m2, c.unidadM2) * 100) / 100;
  if (m2 <= 0) return null;
  const precio = convertirMonto(c.precio, m, monedaEstudio, tc);
  return {
    origen: c.origen, portal: (c.portal === 'ATRIO' ? 'INMOBO' : c.portal) || (c.origen === 'propia' ? 'INMOBO' : 'Portal'), url: c.url ?? null,
    tipo: c.tipo, zona: c.zona, m2, dormitorios: typeof c.dormitorios === 'number' ? c.dormitorios : null,
    precio: Math.round(precio), precioM2: Math.round((precio / m2) * 100) / 100, dias: diasPublicada(c.fechaPublicacion, ahora),
  };
}

/** Rango de m² aceptado alrededor del tamaño de la propiedad estudiada. */
export function dentroDeM2(m2: number, base: number | null, tolerancia: number): boolean {
  if (!base || base <= 0) return true; // sin m² de referencia no se puede filtrar
  return m2 >= base * (1 - tolerancia) && m2 <= base * (1 + tolerancia);
}

/** Sin repetidos (misma url, o mismo portal+precio+m² para los propios) y con un precio por m² razonable. */
export function limpiarComparables(lista: Comparable[], modo: 'venta' | 'renta', moneda: MonedaEstudio, tc: number): Comparable[] {
  const vistos = new Set<string>();
  const salida: Comparable[] = [];
  for (const c of lista) {
    const llave = c.url ?? `${c.portal}|${c.precio}|${c.m2}`;
    if (vistos.has(llave)) continue;
    const usd = convertirMonto(c.precioM2, moneda, 'US$', tc);
    const [min, max] = modo === 'venta' ? [150, 15000] : [1, 150]; // fuera de esto casi seguro es un error de lectura
    if (usd < min || usd > max) continue;
    vistos.add(llave);
    salida.push(c);
  }
  return salida;
}

/* ---------------- Resultados ---------------- */

export function posicionTexto(pct: number | null): string {
  if (pct == null) return 'No disponible';
  const a = Math.abs(pct);
  if (a < 2) return 'Su precio está alineado con el mercado';
  const n = a >= 10 ? Math.round(a) : Math.round(a * 10) / 10;
  return pct > 0 ? `${n}% por encima del mercado` : `${n}% por debajo del mercado`;
}

export type EntradaResultados = {
  sujeto: Pick<Sujeto, 'm2c' | 'precio' | 'moneda'> & { operacion?: Sujeto['operacion'] };
  comparables: Comparable[]; // con o sin excluidos: aquí se ignoran los excluidos
  modo: 'venta' | 'renta';
  tipoCambio: number;
  busquedas?: number;
  /** Renta recomendada por m² calculada con lib/inversion.ts (la pone quien llama, que conoce los supuestos). */
  renta?: { rentaRecomendadaM2: number | null; veredicto: string } | null;
};

export function calcularResultados(e: EntradaResultados): Resultados {
  const usados = e.comparables.filter((c) => !c.excluido);
  const v = usados.map((c) => c.precioM2);
  const pocos = usados.length < MIN_COMPARABLES;
  const med = pocos ? null : medianaDe(v);
  const paso = e.modo === 'venta' ? 1000 : 10;
  const m2 = e.sujeto.m2c && e.sujeto.m2c > 0 ? e.sujeto.m2c : null;

  let sugerido: Resultados['sugerido'] = null;
  if (!pocos && med != null && m2) {
    const p25 = percentil(v, 25)!;
    const p75 = percentil(v, 75)!;
    sugerido = { minimo: redondear(p25 * m2, paso), recomendado: redondear(med * m2, paso), maximo: redondear(p75 * m2, paso) };
  }
  // Posición del precio actual frente al recomendado (equivale a comparar precio por m²)
  const posicionPct = sugerido && e.sujeto.precio && e.sujeto.precio > 0 && sugerido.recomendado > 0
    ? ((e.sujeto.precio - sugerido.recomendado) / sugerido.recomendado) * 100
    : null;

  const dias = usados.map((c) => c.dias).filter((d): d is number => d != null);
  const diasProm = promedio(dias);

  return {
    modo: e.modo, moneda: e.sujeto.moneda, tipoCambio: e.tipoCambio, usados: usados.length,
    promedioM2: pocos ? null : promedio(v), medianaM2: med, p25M2: pocos ? null : percentil(v, 25), p75M2: pocos ? null : percentil(v, 75),
    sugerido, posicionPct, posicionTexto: posicionTexto(posicionPct),
    diasPromedio: diasProm == null ? null : Math.round(diasProm),
    diasTexto: diasProm == null ? 'No disponible' : `${Math.round(diasProm)} días`,
    rentaRecomendadaM2: e.renta?.rentaRecomendadaM2 ?? null, rentaVeredicto: e.renta?.veredicto ?? '',
    nota: pocos ? NOTA_POCOS : '', pocos,
    propiasUsadas: usados.filter((c) => c.origen === 'propia').length, webUsadas: usados.filter((c) => c.origen === 'web').length,
    busquedas: e.busquedas ?? 0,
  };
}

/** Estado en que queda un estudio recién calculado. */
export function estadoTrasCalcular(r: Resultados, exclusiva: boolean): 'listo' | 'revision' {
  if (r.pocos || exclusiva) return 'revision'; // pocos datos o exclusiva: Ekaterina lo revisa y lo envía
  return 'listo';
}

export const operacionIncluyeVenta = (op: Sujeto['operacion']) => op !== 'Rentar';
export const operacionIncluyeRenta = (op: Sujeto['operacion']) => op !== 'Vender';
export const modoDe = (op: Sujeto['operacion']): 'venta' | 'renta' => (op === 'Rentar' ? 'renta' : 'venta');
