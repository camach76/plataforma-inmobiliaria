import { type Cotizacion, type FilaPago, type ResumenAnual, cotizar } from '@/lib/cotizador';

export type EntradaCuotas = {
  precio: number;
  enganchePct: number;      // 0 a 99
  tasaAnual: number;
  anios: number;
  inicio: string;           // "AAAA-MM-01"
  tipoCuota: 'fija' | 'decreciente';
};

/**
 * Cotización de compra con cuota fija (la de los bancos) o decreciente (como el Excel).
 * La decreciente usa tal cual el cotizador probado; la fija es la fórmula de cuota nivelada.
 */
export function cotizarCuotas(e: EntradaCuotas): Cotizacion {
  if (e.tipoCuota === 'decreciente') {
    return cotizar({ precio: e.precio, enganchePct: e.enganchePct, tasaAnual: e.tasaAnual, anios: e.anios, inicio: e.inicio });
  }
  // Se valida con el mismo cotizador (rangos y errores iguales) y se reemplaza la tabla.
  const base = cotizar({ precio: e.precio, enganchePct: e.enganchePct, tasaAnual: e.tasaAnual, anios: e.anios, inicio: e.inicio });
  const meses = base.meses;
  const r = e.tasaAnual / 100 / 12;
  const cuota = r === 0 ? base.financiado / meses : (base.financiado * r) / (1 - Math.pow(1 + r, -meses));
  let saldo = base.financiado;
  const tabla: FilaPago[] = base.tabla.map((f, i) => {
    const interes = saldo * r;
    const capital = i === meses - 1 ? saldo : cuota - interes;
    saldo = Math.max(0, saldo - capital);
    return { ...f, capital, interes, cuota: capital + interes, saldo };
  });
  const anios = new Map<number, ResumenAnual>();
  tabla.forEach((f) => {
    const y = Number(f.mes.slice(0, 4));
    const a = anios.get(y) ?? { anio: y, capital: 0, interes: 0, total: 0 };
    a.capital += f.capital; a.interes += f.interes; a.total += f.cuota;
    anios.set(y, a);
  });
  const totalIntereses = tabla.reduce((s, f) => s + f.interes, 0);
  const totalCuotas = tabla.reduce((s, f) => s + f.cuota, 0);
  return {
    ...base,
    abonoCapital: base.financiado / meses, // referencia: en cuota fija el capital sube cada mes
    primeraCuota: tabla[0].cuota,
    ultimaCuota: tabla[meses - 1].cuota,
    cuotaPromedio: totalCuotas / meses,
    totalIntereses,
    totalPagado: base.enganche + totalCuotas,
    tabla,
    porAnio: [...anios.values()],
  };
}
