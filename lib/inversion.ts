/**
 * Análisis de compra como negocio (para rentar).
 *
 * El metraje y el precio vienen de la propiedad y NO se editan.
 * El cliente mueve: enganche, banco/tasa, plazo, tipo de cuota, mantenimiento,
 * otros gastos, meses vacíos al año, administración, gastos de compra, plusvalía
 * y la renta por m² que quiere probar.
 *
 * Resultado clave: la renta por m² con la que el negocio se paga solo
 * (equilibrio) y lo que le queda al mes con la renta que esté probando.
 */
import { cotizar } from './cotizador';

export type TipoCuota = 'fija' | 'decreciente';

/** Tasas de ejemplo tomadas de la pizarra. Confirmar con cada banco antes de publicar. */
export const BANCOS_EJEMPLO = [
  { banco: 'Banco Industrial', tasaAnual: 7 },
  { banco: 'BAM', tasaAnual: 8 },
  { banco: 'Otro', tasaAnual: 10 },
];

export type EntradaInversion = {
  precio: number;              // de la propiedad, fijo
  metros: number;              // m² de construcción de la propiedad, fijo
  enganche: number;            // monto en la moneda del precio
  tasaAnual: number;           // 7 = 7 %
  anios: number;
  tipoCuota?: TipoCuota;       // 'fija' (bancos, por defecto) o 'decreciente' (como el Excel)
  mantenimiento: number;       // mensual
  otrosGastos?: number;        // mensual: IUSI, seguro, reparaciones
  vacanciaPct?: number;        // % del año sin inquilino. 8 % ≈ 1 mes
  administracionPct?: number;  // % de la renta que cobra quien administra
  gastosCompraPct?: number;    // % del precio: escrituras, impuestos, honorarios
  plusvaliaPct?: number;       // % anual que se espera que suba el valor
  rentaM2: number;             // renta mensual por m² que se quiere probar
  margenObjetivoPct?: number;  // margen sobre el equilibrio para la sugerencia (15 % por defecto)
};

export type Semaforo = 'rentable' | 'justo' | 'no rentable';

export type AnalisisInversion = {
  precioM2: number;
  financiado: number;
  inversionInicial: number;       // enganche + gastos de compra
  cuota: number;                  // fija, o la primera si es decreciente
  cuotaPromedioAnio1: number;
  gastosMensuales: number;        // cuota + mantenimiento + otros
  rentaEquilibrioM2: number;      // renta por m² que cubre todo, ya con vacancia y administración
  rentaSugeridaM2: number;        // equilibrio + margen, redondeada a 0.50 hacia arriba
  rentaMensual: number;           // con la renta que se está probando
  ingresoEfectivo: number;        // renta menos vacancia y administración
  flujoMensual: number;           // ingreso efectivo − gastos (año 1)
  flujoAnual: number;
  retornoEfectivoPct: number;     // flujo anual ÷ inversión inicial
  capRatePct: number;             // (ingreso efectivo − mantenimiento − otros) × 12 ÷ precio
  recuperacionAnios: number | null;
  engancheNecesario: number | null; // enganche para que la renta probada cubra todo
  valorFuturo: number;              // al final del plazo, con la plusvalía
  semaforo: Semaforo;
  porAnio: { anio: number; interes: number; capital: number; cuota: number; renta: number; gastos: number; flujo: number }[];
};

function factorCuotaFija(tasaAnual: number, meses: number): number {
  const r = tasaAnual / 100 / 12;
  return r === 0 ? 1 / meses : r / (1 - Math.pow(1 + r, -meses));
}

function tablaFija(financiado: number, tasaAnual: number, meses: number) {
  const r = tasaAnual / 100 / 12;
  const cuota = financiado * factorCuotaFija(tasaAnual, meses);
  let saldo = financiado;
  const filas: { interes: number; capital: number; cuota: number }[] = [];
  for (let n = 1; n <= meses; n++) {
    const interes = saldo * r;
    const capital = n === meses ? saldo : cuota - interes;
    saldo = Math.max(0, saldo - capital);
    filas.push({ interes, capital, cuota: capital + interes });
  }
  return filas;
}

function validar(e: EntradaInversion) {
  const ok = (v: unknown, min: number, max: number) => typeof v === 'number' && isFinite(v) && v >= min && v <= max;
  if (!ok(e.precio, 1000, 1e10)) throw new Error('Precio no válido');
  if (!ok(e.metros, 1, 100000)) throw new Error('Metraje no válido');
  if (!ok(e.enganche, 0, e.precio)) throw new Error('El enganche debe estar entre 0 y el precio');
  if (!ok(e.tasaAnual, 0, 40)) throw new Error('Tasa no válida');
  if (!ok(e.anios, 1, 30)) throw new Error('Plazo no válido');
  if (!ok(e.mantenimiento, 0, 1e7)) throw new Error('Mantenimiento no válido');
  if (!ok(e.rentaM2, 0, 10000)) throw new Error('Renta por m² no válida');
  for (const k of ['vacanciaPct', 'administracionPct', 'gastosCompraPct'] as const) {
    if (e[k] != null && !ok(e[k], 0, 90)) throw new Error(`Porcentaje no válido: ${k}`);
  }
  if (e.plusvaliaPct != null && !ok(e.plusvaliaPct, -50, 50)) throw new Error('Plusvalía no válida');
}

export function analizarInversion(e: EntradaInversion): AnalisisInversion {
  validar(e);
  const tipo = e.tipoCuota ?? 'fija';
  const meses = Math.round(e.anios * 12);
  const financiado = e.precio - e.enganche;
  const otros = e.otrosGastos ?? 0;
  const vac = (e.vacanciaPct ?? 0) / 100;
  const adm = (e.administracionPct ?? 0) / 100;
  const factorIngreso = (1 - vac) * (1 - adm);

  let filas: { interes: number; capital: number; cuota: number }[];
  if (financiado <= 0) {
    filas = Array.from({ length: meses }, () => ({ interes: 0, capital: 0, cuota: 0 }));
  } else if (tipo === 'fija') {
    filas = tablaFija(financiado, e.tasaAnual, meses);
  } else {
    filas = cotizar({ precio: financiado, tasaAnual: e.tasaAnual, anios: e.anios, inicio: '2025-01-01' })
      .tabla.map((f) => ({ interes: f.interes, capital: f.capital, cuota: f.cuota }));
  }

  const cuota = filas[0].cuota;
  const cuotaPromedioAnio1 = filas.slice(0, 12).reduce((s, f) => s + f.cuota, 0) / Math.min(12, filas.length);
  const gastosMensuales = cuotaPromedioAnio1 + e.mantenimiento + otros;
  const rentaEquilibrioM2 = factorIngreso > 0 ? gastosMensuales / (e.metros * factorIngreso) : Infinity;
  const margen = (e.margenObjetivoPct ?? 15) / 100;
  const rentaSugeridaM2 = Math.ceil(rentaEquilibrioM2 * (1 + margen) * 2) / 2;

  const rentaMensual = e.rentaM2 * e.metros;
  const ingresoEfectivo = rentaMensual * factorIngreso;
  const flujoMensual = ingresoEfectivo - gastosMensuales;
  const flujoAnual = flujoMensual * 12;
  const inversionInicial = e.enganche + e.precio * ((e.gastosCompraPct ?? 0) / 100);
  const noiAnual = (ingresoEfectivo - e.mantenimiento - otros) * 12;

  // Enganche con el que la renta probada cubre cuota + gastos (año 1, cuota fija de referencia)
  let engancheNecesario: number | null = null;
  const disponibleParaCuota = ingresoEfectivo - e.mantenimiento - otros;
  if (disponibleParaCuota > 0) {
    const maxFinanciable = tipo === 'fija'
      ? disponibleParaCuota / factorCuotaFija(e.tasaAnual, meses)
      : disponibleParaCuota / (1 / meses + (e.tasaAnual / 100) / 12);
    engancheNecesario = Math.max(0, Math.min(e.precio, e.precio - maxFinanciable));
  }

  const porAnio: AnalisisInversion['porAnio'] = [];
  for (let a = 0; a < Math.ceil(meses / 12); a++) {
    const t = filas.slice(a * 12, a * 12 + 12);
    const interes = t.reduce((s, f) => s + f.interes, 0);
    const capital = t.reduce((s, f) => s + f.capital, 0);
    const cuotaA = interes + capital;
    const renta = ingresoEfectivo * t.length;
    const gastos = cuotaA + (e.mantenimiento + otros) * t.length;
    porAnio.push({ anio: a + 1, interes, capital, cuota: cuotaA, renta, gastos, flujo: renta - gastos });
  }

  const retornoEfectivoPct = inversionInicial > 0 ? (flujoAnual / inversionInicial) * 100 : 0;
  const semaforo: Semaforo = flujoMensual < 0 ? 'no rentable'
    : flujoMensual < gastosMensuales * 0.1 ? 'justo' : 'rentable';

  return {
    precioM2: e.precio / e.metros,
    financiado: Math.max(0, financiado),
    inversionInicial,
    cuota,
    cuotaPromedioAnio1,
    gastosMensuales,
    rentaEquilibrioM2,
    rentaSugeridaM2,
    rentaMensual,
    ingresoEfectivo,
    flujoMensual,
    flujoAnual,
    retornoEfectivoPct,
    capRatePct: (noiAnual / e.precio) * 100,
    recuperacionAnios: flujoAnual > 0 && inversionInicial > 0 ? inversionInicial / flujoAnual : null,
    engancheNecesario,
    valorFuturo: e.precio * Math.pow(1 + (e.plusvaliaPct ?? 0) / 100, e.anios),
    semaforo,
    porAnio,
  };
}

/* ------------------------------------------------------------------ */
/* Recomendación: une el estudio de mercado (hecho por la AI) con los   */
/* números del cliente. La AI aporta datos; el número final sale de     */
/* aquí, para que siempre cuadre con la calculadora.                     */
/* ------------------------------------------------------------------ */

export type MercadoRenta = {
  minM2: number;        // renta mensual por m² más baja de propiedades parecidas en la zona
  maxM2: number;        // la más alta
  medianaM2: number;
  comparables: number;  // cuántos anuncios encontró
};

export type Recomendacion = {
  rentaRecomendadaM2: number;
  veredicto: 'se paga sola a precio de mercado' | 'solo arriba del mercado' | 'sin datos de mercado';
  engancheParaMercado: number | null;  // enganche con el que la mediana del mercado cubre todo
};

const medio = (x: number) => Math.round(x * 2) / 2;

export function recomendarRenta(
  e: EntradaInversion,
  mercado: MercadoRenta | null,
): Recomendacion {
  const a = analizarInversion(e);
  if (!mercado || mercado.comparables < 3) {
    return { rentaRecomendadaM2: a.rentaSugeridaM2, veredicto: 'sin datos de mercado', engancheParaMercado: null };
  }
  const objetivo = a.rentaSugeridaM2;
  if (objetivo <= mercado.maxM2) {
    // Dentro del mercado: lo que necesita el negocio, sin bajar del piso de la zona
    const r = Math.min(mercado.maxM2, Math.max(objetivo, mercado.minM2));
    return { rentaRecomendadaM2: medio(r), veredicto: 'se paga sola a precio de mercado', engancheParaMercado: null };
  }
  // El negocio necesita más de lo que paga el mercado: recomendar la mediana y decir qué enganche haría falta
  const conMediana = analizarInversion({ ...e, rentaM2: mercado.medianaM2 });
  return {
    rentaRecomendadaM2: medio(mercado.medianaM2),
    veredicto: 'solo arriba del mercado',
    engancheParaMercado: conMediana.engancheNecesario,
  };
}
