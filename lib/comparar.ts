import { cotizarCuotas } from '@/lib/cuotas';
import { type MonedaProp, type OpcionFin, tasaDe } from '@/lib/financiamiento-reglas';
import { convertir } from '@/lib/moneda';

export type FilaComparar = {
  id: number;
  entidad: string;
  producto: string;
  moneda: MonedaProp;
  tasa: number;
  tipoCuota: 'fija' | 'decreciente';
  anios: number;
  /** Cuota mensual (la primera, si es decreciente) y total de intereses, ya en la moneda que se está viendo. */
  cuota: number;
  intereses: number;
};

/**
 * Cuota de cada opción en cada moneda en que la ofrece, para el mismo precio, enganche y plazo
 * (ajustados al máximo y al mínimo de cada banco). Todo se pasa a la moneda `vista` y se ordena por cuota.
 */
export function compararOpciones(a: {
  opciones: OpcionFin[]; precio: number; monedaPrecio: MonedaProp; vista: MonedaProp; tc: number;
  anios: number; enganchePct: number; inicio: string;
}): FilaComparar[] {
  const filas: FilaComparar[] = [];
  for (const o of a.opciones) {
    for (const moneda of ['Q', 'US$'] as const) {
      const tasa = tasaDe(o, moneda);
      if (tasa == null) continue;
      const anios = Math.min(Math.max(a.anios, 1), o.plazoMaxAnios, 30);
      const eng = Math.min(Math.max(a.enganchePct, o.enganchePct), 99);
      try {
        const c = cotizarCuotas({
          precio: convertir(a.precio, a.monedaPrecio, moneda, a.tc), enganchePct: eng, tasaAnual: tasa, anios,
          inicio: `${a.inicio}-01`, tipoCuota: o.tipoCuota,
        });
        filas.push({
          id: o.id, entidad: o.entidad, producto: o.producto, moneda, tasa, tipoCuota: o.tipoCuota, anios,
          cuota: convertir(c.primeraCuota, moneda, a.vista, a.tc), intereses: convertir(c.totalIntereses, moneda, a.vista, a.tc),
        });
      } catch { /* valores fuera de rango: esa fila no se muestra */ }
    }
  }
  return filas.sort((x, y) => x.cuota - y.cuota);
}
