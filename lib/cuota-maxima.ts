// Búsqueda por cuota mensual: de la cuota que alguien puede pagar al precio máximo que alcanza (y al revés).
import { type MonedaProp, type OpcionFin, tasaDe } from '@/lib/financiamiento-reglas';
import { aMoneda, convertir } from '@/lib/moneda';

export const ENGANCHE_MIN_PCT = 15; // los bancos piden al menos 15 %
export const ENGANCHE_MAX_PCT = 90;
export const PLAZO_MIN = 1;
export const PLAZO_MAX = 30;
export const ENGANCHE_BUSQUEDA = 15; // por defecto en la búsqueda por cuota
export const PLAZO_BUSQUEDA = 25;

export type EntradaCuota = {
  tasaAnual: number;                  // 8 = 8 % anual
  anios: number;
  enganchePct: number;
  tipoCuota: 'fija' | 'decreciente';  // decreciente: se usa la primera cuota
};

/** Cuota mensual por cada unidad de monto financiado. */
function factor(e: Pick<EntradaCuota, 'tasaAnual' | 'anios' | 'tipoCuota'>): number {
  const n = Math.round(e.anios * 12);
  const r = e.tasaAnual / 100 / 12;
  if (e.tipoCuota === 'decreciente') return 1 / n + r; // primera cuota: capital parejo + interés del saldo completo
  return r === 0 ? 1 / n : r / (1 - Math.pow(1 + r, -n));
}

/** Cuota mensual aproximada (la primera, si es decreciente) para comprar `precio`. */
export function cuotaAproximada(precio: number, e: EntradaCuota): number {
  const financiado = precio * (1 - e.enganchePct / 100);
  return financiado * factor(e);
}

/** Precio máximo de propiedad que alcanza con esa cuota mensual. */
export function precioMaximoDesdeCuota(cuota: number, e: EntradaCuota): number {
  if (!(cuota > 0)) return 0;
  const financiado = cuota / factor(e);
  return financiado / (1 - e.enganchePct / 100);
}

/** Pone enganche y plazo dentro de lo permitido (y de lo que pide el banco, si se eligió uno). */
export function ajustarBusqueda(a: { enganchePct: number; anios: number; opcion?: OpcionFin | null }): { enganchePct: number; anios: number } {
  const minEng = Math.max(ENGANCHE_MIN_PCT, Math.min(a.opcion?.enganchePct ?? 0, ENGANCHE_MAX_PCT));
  const maxAnios = Math.min(PLAZO_MAX, a.opcion?.plazoMaxAnios ?? PLAZO_MAX);
  return {
    enganchePct: Math.min(Math.max(a.enganchePct, minEng), ENGANCHE_MAX_PCT),
    anios: Math.min(Math.max(Math.round(a.anios), PLAZO_MIN), maxAnios),
  };
}

/** Tasa promedio de los bancos que ofrecen crédito en esa moneda (sin contar la fila "Promedio del sistema"). */
export function tasaPromedio(opciones: OpcionFin[], moneda: MonedaProp): number | null {
  const tasas = opciones.filter((o) => !/^promedio/i.test(o.entidad)).map((o) => tasaDe(o, moneda)).filter((t): t is number => t != null);
  if (!tasas.length) return null;
  return tasas.reduce((s, t) => s + t, 0) / tasas.length;
}

/** Tasa de respaldo si no hay ninguna en la tabla (se avisa en pantalla como aproximada). */
export const TASA_RESPALDO: Record<MonedaProp, number> = { Q: 8.5, 'US$': 8 };

export type ParametrosBusqueda = { cuota: number; moneda: MonedaProp; enganchePct: number; anios: number; tasaAnual: number; tipoCuota: 'fija' | 'decreciente' };

/** Lee los parámetros de la búsqueda de la dirección (?cuota=&cmon=&eng=&plazo=&banco=). Devuelve null si no hay búsqueda válida. */
export function leerBusquedaCuota(p: Record<string, string | undefined>, opciones: OpcionFin[]): ParametrosBusqueda | null {
  const cuota = Number(p.cuota);
  if (!Number.isFinite(cuota) || cuota <= 0 || cuota > 1e8) return null;
  const moneda: MonedaProp = p.cmon === 'US$' ? 'US$' : 'Q';
  const opcion = p.banco && p.banco !== 'prom' ? opciones.find((o) => String(o.id) === p.banco && tasaDe(o, moneda) != null) ?? null : null;
  const { enganchePct, anios } = ajustarBusqueda({
    enganchePct: Number(p.eng) > 0 ? Number(p.eng) : ENGANCHE_BUSQUEDA,
    anios: Number(p.plazo) > 0 ? Number(p.plazo) : PLAZO_BUSQUEDA,
    opcion,
  });
  const tasaAnual = opcion ? tasaDe(opcion, moneda)! : (tasaPromedio(opciones, moneda) ?? TASA_RESPALDO[moneda]);
  return { cuota, moneda, enganchePct, anios, tasaAnual, tipoCuota: opcion?.tipoCuota ?? 'fija' };
}

/* ---------- Qué propiedades entran en la cuota ---------- */
type ConPrecio = { operacion: string; precio: number | null; moneda: string };

/** Precio de la propiedad en la moneda de la búsqueda (con el tipo de cambio), o null si no está en venta. */
export function precioEnVenta(p: ConPrecio, moneda: MonedaProp, tc: number): number | null {
  if (p.operacion === 'Rentar' || p.precio == null) return null;
  return convertir(p.precio, aMoneda(p.moneda), moneda, tc);
}

/** Propiedades en venta cuyo precio alcanza con esa cuota. */
export function quePropiedadesAlcanzan<T extends ConPrecio>(props: T[], precioMax: number, moneda: MonedaProp, tc: number): T[] {
  return props.filter((p) => { const x = precioEnVenta(p, moneda, tc); return x != null && x <= precioMax; });
}

/** Las `n` más cercanas por encima del precio máximo (de menor a mayor precio). */
export function masCercanasArriba<T extends ConPrecio>(props: T[], precioMax: number, moneda: MonedaProp, tc: number, n = 3): T[] {
  return props
    .map((p) => ({ p, x: precioEnVenta(p, moneda, tc) }))
    .filter((a): a is { p: T; x: number } => a.x != null && a.x > precioMax)
    .sort((a, b) => a.x - b.x).slice(0, n).map((a) => a.p);
}
