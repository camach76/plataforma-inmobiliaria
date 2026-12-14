// El crédito se calcula y se muestra en UNA sola moneda: la que eligió el comprador en el cotizador.
import { type Cotizacion } from '@/lib/cotizador';
import { cotizarCuotas } from '@/lib/cuotas';
import { type Moneda, convertir } from '@/lib/moneda';
import { filasAnuales, filasMensuales } from '@/lib/tabla-pagos';

export const numeroTexto = (n: number, dec = 0) => n.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });
export const dineroEn = (moneda: Moneda, x: number, dec = 0) => `${moneda} ${numeroTexto(x, dec)}`;

/**
 * Cotiza en la moneda del crédito: si la propiedad está en otra moneda, el precio se convierte
 * con el tipo de cambio y la tasa es la de esa moneda.
 */
export function cotizarEnMoneda(a: {
  precio: number; monedaPrecio: Moneda; moneda: Moneda; tc: number;
  enganchePct: number; tasaAnual: number; anios: number; inicio: string; tipoCuota: 'fija' | 'decreciente';
}): { moneda: Moneda; precioConvertido: number; cotizacion: Cotizacion } {
  const precioConvertido = convertir(a.precio, a.monedaPrecio, a.moneda, a.tc);
  return {
    moneda: a.moneda,
    precioConvertido,
    cotizacion: cotizarCuotas({ precio: precioConvertido, enganchePct: a.enganchePct, tasaAnual: a.tasaAnual, anios: a.anios, inicio: a.inicio, tipoCuota: a.tipoCuota }),
  };
}

/** Todos los montos que se ven en las tablas de pagos, ya con su moneda. */
export function montosVisibles(c: Cotizacion, moneda: Moneda): string[] {
  const salida: string[] = [];
  for (const f of filasMensuales(c)) {
    for (const x of [f.cuota, f.capital, f.interes, f.saldo]) if (x != null) salida.push(dineroEn(moneda, x, 2));
  }
  for (const f of filasAnuales(c)) for (const x of [f.cuota, f.capital, f.interes, f.saldo]) salida.push(dineroEn(moneda, x, 2));
  return salida;
}
