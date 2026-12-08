// Monedas y conversión. Código puro: se usa igual en el servidor y en el navegador.

export type Moneda = 'Q' | 'US$';
/** Quetzales por cada dólar, la fecha del dato y de dónde salió. */
export type TipoCambio = { valor: number; fecha: string; origen: 'banguat' | 'guardado' | 'configuracion' };

export const otraMoneda = (m: Moneda): Moneda => (m === 'Q' ? 'US$' : 'Q');

export function aMoneda(x: string | null | undefined): Moneda {
  return x === 'Q' ? 'Q' : 'US$';
}

/** Pasa un monto de una moneda a otra con el tipo de cambio (quetzales por dólar). */
export function convertir(monto: number, de: Moneda, a: Moneda, tc: number): number {
  if (de === a) return monto;
  return de === 'US$' ? monto * tc : monto / tc;
}

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

/** "2026-12-08" → "8 de diciembre de 2026". */
export function fechaLarga(iso: string): string {
  const [a, m, d] = iso.slice(0, 10).split('-').map(Number);
  if (!a || !m || !d) return iso;
  return `${d} de ${MESES[m - 1]} de ${a}`;
}

/** 7.6518 → "7.6518"; 7.64 → "7.64" (mínimo dos decimales). */
export function tcTexto(tc: number): string {
  const s = tc.toFixed(4).replace(/0+$/, '');
  const dec = s.split('.')[1] ?? '';
  return dec.length >= 2 ? s : tc.toFixed(2);
}

export function notaTipoCambio(tc: TipoCambio): string {
  const fuente = tc.origen === 'configuracion' ? 'Tipo de cambio de referencia' : 'Tipo de cambio de referencia Banguat';
  return `${fuente} del ${fechaLarga(tc.fecha)}: Q${tcTexto(tc.valor)} por US$1`;
}

const num = (x: number, dec = 0) => Number(x).toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });

export function montoTexto(moneda: Moneda, x: number, dec = 0): string {
  return `${moneda} ${num(x, dec)}`;
}

/** 1,500,000 → "Q 1.5 M"; 75,000 → "Q 75 mil". */
export function cortoEn(moneda: Moneda, x: number): string {
  if (x >= 1e6) return `${moneda} ${(x / 1e6).toFixed(x >= 1e8 ? 0 : 1)} M`;
  if (x >= 1e3) return `${moneda} ${Math.round(x / 1e3)} mil`;
  return `${moneda} ${num(Math.round(x))}`;
}

/**
 * Cómo se ve el precio de una propiedad para quien mira en `vista`.
 * Misma moneda: el precio tal cual. Otra moneda: "≈ convertido" y debajo el precio original.
 */
export function verMonto(moneda: Moneda, x: number | null, vista: Moneda, tc: number, dec = 0): { principal: string; original: string | null } {
  if (x == null) return { principal: 'Consultar', original: null };
  if (moneda === vista) return { principal: montoTexto(moneda, x, dec), original: null };
  return { principal: '≈ ' + montoTexto(vista, convertir(x, moneda, vista, tc), dec), original: montoTexto(moneda, x, dec) };
}
