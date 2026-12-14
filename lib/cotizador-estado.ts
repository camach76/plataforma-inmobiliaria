import { ENGANCHE_MAX_PCT, ENGANCHE_MIN_PCT, PLAZO_MAX } from '@/lib/cuota-maxima';
import { convertir } from '@/lib/moneda';
import { type MonedaProp, type OpcionFin, tasaDe } from '@/lib/financiamiento-reglas';

/** Lo que mueve el cliente en el cotizador de una propiedad (el precio, la moneda y los m² son de la propiedad). */
export type EstadoCot = {
  tab: 'vivir' | 'negocio';
  mc: MonedaProp;                   // moneda del crédito (puede ser distinta a la del precio)
  fin: string;                      // 'b12' = opción de la tabla, 'privado' o 'contado'
  anios: number | null;
  enganchePct: number | null;
  tasaPrivada: number | null;
  cuotaPrivada: 'fija' | 'decreciente';
  inicio: string;                   // "AAAA-MM"
  mantenimiento: number | null;     // mensual
  otros: number | null;             // mensual
  mesesVacios: number | null;       // al año
  admPct: number | null;
  compraPct: number | null;
  plusvaliaPct: number | null;
  rentaM2: number | null;           // en la moneda del crédito; null = la recomendada
};

export type Financiamiento = {
  tipo: 'banco' | 'privado' | 'contado';
  opcion: OpcionFin | null;
  tasa: number | null;              // fija si es banco
  tipoCuota: 'fija' | 'decreciente';
  maxAnios: number;
  minEnganchePct: number;
};

export const MAX_ENGANCHE_PCT = ENGANCHE_MAX_PCT; // 90 %

export function financiamientoDe(e: EstadoCot, opciones: OpcionFin[]): Financiamiento {
  const moneda = e.mc;
  if (e.fin === 'contado') return { tipo: 'contado', opcion: null, tasa: 0, tipoCuota: 'fija', maxAnios: 30, minEnganchePct: 100 };
  const o = e.fin.startsWith('b') ? opciones.find((x) => `b${x.id}` === e.fin) : undefined;
  if (o && tasaDe(o, moneda) != null) {
    return { tipo: 'banco', opcion: o, tasa: tasaDe(o, moneda), tipoCuota: o.tipoCuota, maxAnios: Math.min(PLAZO_MAX, o.plazoMaxAnios), minEnganchePct: Math.max(ENGANCHE_MIN_PCT, Math.min(o.enganchePct, MAX_ENGANCHE_PCT)) };
  }
  return { tipo: 'privado', opcion: null, tasa: e.tasaPrivada, tipoCuota: e.cuotaPrivada, maxAnios: PLAZO_MAX, minEnganchePct: ENGANCHE_MIN_PCT };
}

/** Primera opción de banco que ofrece crédito en esa moneda. */
export const primeraDisponible = (opciones: OpcionFin[], moneda: MonedaProp) => opciones.find((o) => tasaDe(o, moneda) != null);

export function estadoInicial(opciones: OpcionFin[], inicio: string, moneda: MonedaProp): EstadoCot {
  const primera = primeraDisponible(opciones, moneda);
  const e: EstadoCot = {
    tab: 'vivir', mc: moneda, fin: primera ? `b${primera.id}` : 'privado', anios: 20, enganchePct: 20, tasaPrivada: 10, cuotaPrivada: 'fija',
    inicio, mantenimiento: 0, otros: 0, mesesVacios: 1, admPct: 0, compraPct: 0, plusvaliaPct: 0, rentaM2: null,
  };
  return e;
}

const num = (v: string | undefined, min: number, max: number): number | undefined => {
  if (v == null || v.trim() === '') return undefined;
  const n = Number(v);
  return Number.isFinite(n) && n >= min && n <= max ? n : undefined;
};

/**
 * Cambia la moneda del crédito y de todo el cálculo. Lo que escribió el cliente en dinero (mantenimiento,
 * otros gastos, renta por m²) se convierte con el tipo de cambio; los porcentajes y los plazos no cambian.
 */
export function cambiarMoneda(e: EstadoCot, nueva: MonedaProp, tc: number): EstadoCot {
  if (e.mc === nueva) return e;
  const conv = (x: number | null, dec: number) => (x == null ? null : Math.round(convertir(x, e.mc, nueva, tc) * 10 ** dec) / 10 ** dec);
  return { ...e, mc: nueva, mantenimiento: conv(e.mantenimiento, 0), otros: conv(e.otros, 0), rentaM2: conv(e.rentaM2, 2) };
}

/** Ajusta plazo y enganche a lo que permite la opción elegida (y cambia de opción si ya no ofrece crédito en esa moneda). */
export function ajustar(e0: EstadoCot, opciones: OpcionFin[]): EstadoCot {
  let e = e0;
  if (e.fin.startsWith('b') && !opciones.some((o) => `b${o.id}` === e.fin && tasaDe(o, e.mc) != null)) {
    const otra = primeraDisponible(opciones, e.mc);
    e = { ...e, fin: otra ? `b${otra.id}` : 'privado' };
  }
  const f = financiamientoDe(e, opciones);
  if (f.tipo === 'contado') return e;
  const anios = e.anios == null ? e.anios : Math.min(Math.max(e.anios, 1), f.maxAnios);
  const eng = e.enganchePct == null ? e.enganchePct : Math.min(Math.max(e.enganchePct, f.minEnganchePct), MAX_ENGANCHE_PCT);
  return { ...e, anios, enganchePct: eng };
}

/** `opciones` son todas las que aplican al tipo de propiedad; cada una trae tasa en una o en las dos monedas. */
export function estadoDesdeParams(p: Record<string, string | undefined>, opciones: OpcionFin[], monedaPropiedad: MonedaProp, inicio: string, conNegocio: boolean): EstadoCot {
  const mc: MonedaProp = p.mc === 'Q' || p.mc === 'US$' ? p.mc : monedaPropiedad;
  const e = estadoInicial(opciones, inicio, mc);
  if (p.tab === 'negocio' && conNegocio) e.tab = 'negocio';
  if (p.fin === 'contado' || p.fin === 'privado') e.fin = p.fin;
  else if (p.fin && opciones.some((o) => `b${o.id}` === p.fin && tasaDe(o, mc) != null)) e.fin = p.fin;
  e.anios = num(p.anios, 1, 30) ?? e.anios;
  e.enganchePct = num(p.eng, 0, MAX_ENGANCHE_PCT) ?? e.enganchePct;
  e.tasaPrivada = num(p.tasa, 0, 40) ?? e.tasaPrivada;
  if (p.cuota === 'fija' || p.cuota === 'decreciente') e.cuotaPrivada = p.cuota;
  if (p.inicio && /^\d{4}-(0[1-9]|1[0-2])$/.test(p.inicio)) e.inicio = p.inicio;
  e.mantenimiento = num(p.mant, 0, 1e7) ?? e.mantenimiento;
  e.otros = num(p.otros, 0, 1e7) ?? e.otros;
  e.mesesVacios = num(p.vac, 0, 10) ?? e.mesesVacios;
  e.admPct = num(p.adm, 0, 90) ?? e.admPct;
  e.compraPct = num(p.compra, 0, 90) ?? e.compraPct;
  e.plusvaliaPct = num(p.plus, -50, 50) ?? e.plusvaliaPct;
  e.rentaM2 = num(p.renta, 0, 10000) ?? null;
  return ajustar(e, opciones);
}

export function paramsDesdeEstado(e: EstadoCot): string {
  const q = new URLSearchParams();
  const pon = (k: string, v: number | string | null) => { if (v != null) q.set(k, String(v)); };
  q.set('tab', e.tab);
  q.set('mc', e.mc);
  q.set('fin', e.fin);
  pon('anios', e.anios); pon('eng', e.enganchePct);
  if (e.fin === 'privado') { pon('tasa', e.tasaPrivada); q.set('cuota', e.cuotaPrivada); }
  q.set('inicio', e.inicio);
  if (e.tab === 'negocio') {
    pon('mant', e.mantenimiento); pon('otros', e.otros); pon('vac', e.mesesVacios); pon('adm', e.admPct);
    pon('compra', e.compraPct); pon('plus', e.plusvaliaPct); pon('renta', e.rentaM2);
  }
  return q.toString();
}

/** Mes siguiente al de hoy, "AAAA-MM". */
export function proximoMesTexto(hoy = new Date()): string {
  const a = hoy.getMonth() === 11 ? hoy.getFullYear() + 1 : hoy.getFullYear();
  return `${a}-${String(((hoy.getMonth() + 1) % 12) + 1).padStart(2, '0')}`;
}
