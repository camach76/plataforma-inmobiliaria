import type { EstadoCot, Financiamiento } from '@/lib/cotizador-estado';
import { type EntradaInversion, type MercadoRenta, analizarInversion, recomendarRenta } from '@/lib/inversion';
import { type Moneda, convertir } from '@/lib/moneda';

export type EstudioMercado = {
  estado: 'en curso' | 'listo' | 'error' | null;
  comparables: number;
  minM2Usd: number | null;
  maxM2Usd: number | null;
  medianaM2Usd: number | null;
};

/** El estudio guarda la renta por m² en dólares; aquí se pasa a la moneda en que se está calculando. */
export function mercadoEnMoneda(estudio: EstudioMercado, moneda: Moneda, tc: number): MercadoRenta | null {
  if (estudio.estado !== 'listo' || estudio.minM2Usd == null || estudio.maxM2Usd == null || estudio.medianaM2Usd == null) return null;
  return {
    minM2: convertir(estudio.minM2Usd, 'US$', moneda, tc), maxM2: convertir(estudio.maxM2Usd, 'US$', moneda, tc),
    medianaM2: convertir(estudio.medianaM2Usd, 'US$', moneda, tc), comparables: estudio.comparables,
  };
}

/**
 * Análisis "Como negocio". El resultado va en la moneda del crédito (`e.mc`): para verlo en otra moneda se
 * convierten las entradas (ver cambiarMoneda) y se vuelve a calcular.
 *
 * La renta recomendada se redondea a 0.50 por m²; ese redondeo pesa distinto en dólares que en quetzales y
 * podía dar una recomendación diferente según la moneda. Por eso se calcula siempre en la moneda de la
 * propiedad y luego se convierte: la recomendación, el semáforo y el retorno no dependen de la moneda que se mira.
 */
export function calcularNegocio(a: {
  precioPropiedad: number; monedaPropiedad: Moneda; tc: number; metros: number; e: EstadoCot; fin: Financiamiento; estudio: EstudioMercado;
}) {
  const { e, fin, metros, tc } = a;
  const mc = e.mc;
  const mercado = mercadoEnMoneda(a.estudio, mc, tc);
  const precio = convertir(a.precioPropiedad, a.monedaPropiedad, mc, tc);
  try {
    if (fin.tasa == null || e.anios == null || e.mantenimiento == null || e.otros == null || e.mesesVacios == null || e.admPct == null || e.compraPct == null || e.plusvaliaPct == null || e.enganchePct == null)
      throw new Error('vacío');
    const entrada = (precioM: number, mant: number, otros: number): EntradaInversion => ({
      precio: precioM, metros, enganche: fin.tipo === 'contado' ? precioM : (precioM * e.enganchePct!) / 100,
      tasaAnual: fin.tasa!, anios: e.anios!, tipoCuota: fin.tipoCuota, mantenimiento: mant, otrosGastos: otros,
      vacanciaPct: (e.mesesVacios! / 12) * 100, administracionPct: e.admPct!, gastosCompraPct: e.compraPct!, plusvaliaPct: e.plusvaliaPct!, rentaM2: 0,
    });
    const base = entrada(precio, e.mantenimiento, e.otros);

    // Recomendación calculada en la moneda de la propiedad y pasada a la del crédito
    const mp = a.monedaPropiedad;
    const baseP = entrada(a.precioPropiedad, convertir(e.mantenimiento, mc, mp, tc), convertir(e.otros, mc, mp, tc));
    const recP = recomendarRenta(baseP, mercadoEnMoneda(a.estudio, mp, tc));
    const rec = {
      ...recP,
      rentaRecomendadaM2: convertir(recP.rentaRecomendadaM2, mp, mc, tc),
      engancheParaMercado: recP.engancheParaMercado == null ? null : convertir(recP.engancheParaMercado, mp, mc, tc),
    };
    const renta = e.rentaM2 ?? rec.rentaRecomendadaM2;
    return { a: analizarInversion({ ...base, rentaM2: renta }), rec, renta, base, error: '' };
  } catch {
    return { a: null, rec: null, renta: 0, base: null, error: 'Revise los valores marcados: hay alguno vacío o fuera del rango permitido.' };
  }
}
