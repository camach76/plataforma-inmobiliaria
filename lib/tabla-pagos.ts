// Tablas de pagos del cotizador "Para vivir". Código puro: se prueba solo.
import type { Cotizacion } from '@/lib/cotizador';

export type FilaMes = {
  numero: number | null; // null en la fila "Saldo inicial"
  mes: string | null;    // "AAAA-MM-01"
  cuota: number | null;
  capital: number | null;
  interes: number | null;
  saldo: number;
};

/** Mes a mes. La primera fila es el "Saldo inicial" (precio − enganche). */
export function filasMensuales(c: Cotizacion): FilaMes[] {
  return [
    { numero: null, mes: null, cuota: null, capital: null, interes: null, saldo: c.financiado },
    ...c.tabla.map((f) => ({ numero: f.numero, mes: f.mes, cuota: f.cuota, capital: f.capital, interes: f.interes, saldo: f.saldo })),
  ];
}

export type FilaAnio = { anio: number; cuota: number; capital: number; interes: number; saldo: number };

/** Resumen por año: las mismas columnas sumadas y el saldo al final de cada año. */
export function filasAnuales(c: Cotizacion): FilaAnio[] {
  const anios = new Map<number, FilaAnio>();
  for (const f of c.tabla) {
    const y = Number(f.mes.slice(0, 4));
    const a = anios.get(y) ?? { anio: y, cuota: 0, capital: 0, interes: 0, saldo: f.saldo };
    a.cuota += f.cuota; a.capital += f.capital; a.interes += f.interes; a.saldo = f.saldo;
    anios.set(y, a);
  }
  return [...anios.values()];
}
