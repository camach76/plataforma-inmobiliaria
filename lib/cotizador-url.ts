import { VALORES_EXCEL } from '@/lib/cotizador';

/** Estado del formulario del cotizador. null = casilla vacía. */
export type EstadoCotizador = {
  moneda: 'US$' | 'Q';
  modo: 'metro' | 'total';
  metros: number | null;
  precioPorMetro: number | null;
  precio: number | null;
  enganchePct: number | null;
  tasaAnual: number | null;
  anios: number | null;
  inicio: string; // "AAAA-MM"
  rentaPorMetro: number | null;
};

export function estadoInicial(inicio: string): EstadoCotizador {
  return {
    moneda: 'US$', modo: 'metro',
    metros: VALORES_EXCEL.metros, precioPorMetro: VALORES_EXCEL.precioPorMetro,
    precio: VALORES_EXCEL.metros * VALORES_EXCEL.precioPorMetro,
    enganchePct: 0, tasaAnual: VALORES_EXCEL.tasaAnual, anios: VALORES_EXCEL.anios,
    inicio, rentaPorMetro: VALORES_EXCEL.rentaPorMetro,
  };
}

const numeroDe = (v: string | undefined, min: number, max: number): number | undefined => {
  if (v == null || v.trim() === '') return undefined;
  const n = Number(v);
  return Number.isFinite(n) && n >= min && n <= max ? n : undefined;
};

/** Lee ?metros=&ppm=&precio=&enganche=&tasa=&anios=&inicio=&renta=&moneda=USD|GTQ */
export function estadoDesdeParams(p: Record<string, string | undefined>, inicioPorDefecto: string): EstadoCotizador {
  const e = estadoInicial(inicioPorDefecto);
  if (p.moneda === 'GTQ' || p.moneda === 'USD') e.moneda = p.moneda === 'GTQ' ? 'Q' : 'US$';
  const metros = numeroDe(p.metros, 1, 100000);
  const ppm = numeroDe(p.ppm, 1, 1e6);
  const precio = numeroDe(p.precio, 1000, 1e10);
  if (metros != null) e.metros = metros;
  if (ppm != null) { e.precioPorMetro = ppm; e.precio = Math.round(ppm * (e.metros ?? 1)); }
  if (precio != null) {
    e.modo = 'total'; e.precio = precio;
    if (metros == null) { e.metros = null; e.rentaPorMetro = null; } // sin metros no hay renta que comparar
  }
  e.enganchePct = numeroDe(p.enganche, 0, 99) ?? e.enganchePct;
  e.tasaAnual = numeroDe(p.tasa, 0, 40) ?? e.tasaAnual;
  e.anios = numeroDe(p.anios, 1, 30) ?? e.anios;
  if (p.inicio && /^\d{4}-(0[1-9]|1[0-2])$/.test(p.inicio)) e.inicio = p.inicio;
  if (p.renta != null) e.rentaPorMetro = numeroDe(p.renta, 0, 10000) ?? null;
  return e;
}

export function paramsDesdeEstado(e: EstadoCotizador): string {
  const q = new URLSearchParams();
  q.set('moneda', e.moneda === 'Q' ? 'GTQ' : 'USD');
  if (e.metros != null) q.set('metros', String(e.metros));
  if (e.modo === 'total') { if (e.precio != null) q.set('precio', String(e.precio)); }
  else if (e.precioPorMetro != null) q.set('ppm', String(e.precioPorMetro));
  if (e.enganchePct != null) q.set('enganche', String(e.enganchePct));
  if (e.tasaAnual != null) q.set('tasa', String(e.tasaAnual));
  if (e.anios != null) q.set('anios', String(e.anios));
  q.set('inicio', e.inicio);
  q.set('renta', e.rentaPorMetro == null ? '' : String(e.rentaPorMetro));
  return q.toString();
}

/** Mes siguiente al de hoy, "AAAA-MM". */
export function proximoMesTexto(hoy = new Date()): string {
  const a = hoy.getMonth() === 11 ? hoy.getFullYear() + 1 : hoy.getFullYear();
  return `${a}-${String(((hoy.getMonth() + 1) % 12) + 1).padStart(2, '0')}`;
}
