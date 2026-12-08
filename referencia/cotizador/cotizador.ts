/**
 * Cotizador de compra con financiamiento directo.
 * Réplica de "formato_compra_bodega.xlsx" (hoja AMORTIZACIONES INVERSIÓN):
 *
 *   Precio            = metros × precio por m²
 *   Monto a financiar = precio − enganche          (el Excel no tiene enganche: 0)
 *   Abono a capital   = monto a financiar ÷ meses  (fijo cada mes)
 *   Interés del mes   = saldo anterior × tasa anual ÷ 365 × días del mes
 *   Cuota del mes     = abono a capital + interés  (baja cada mes)
 *   Renta de referencia = metros × renta por m² al mes
 *
 * Los montos van en la moneda del precio (el Excel usa dólares).
 */

export type EntradaCotizacion = {
  precio?: number;           // precio total. Si viene, se usa en lugar de metros × precio por m²
  metros?: number;           // m² de la propiedad
  precioPorMetro?: number;   // precio por m²
  enganchePct?: number;      // 0 a 100. Por defecto 0, como el Excel
  tasaAnual: number;         // 8 = 8 % anual
  anios: number;             // plazo en años
  inicio?: string;           // primer mes de pago, "AAAA-MM-01". Por defecto el próximo mes
  rentaPorMetro?: number;    // renta mensual por m², para comparar (el Excel usa 12)
};

export type FilaPago = {
  numero: number;
  mes: string;       // "AAAA-MM-01"
  dias: number;
  capital: number;
  interes: number;
  cuota: number;
  saldo: number;
};

/** Valores por defecto del Excel. El equipo los puede cambiar aquí. */
export const VALORES_EXCEL = { metros: 300, precioPorMetro: 1900, tasaAnual: 8, anios: 10, rentaPorMetro: 12 };

export type ResumenAnual = { anio: number; capital: number; interes: number; total: number };

export type Cotizacion = {
  precio: number;
  enganche: number;
  financiado: number;
  meses: number;
  abonoCapital: number;
  primeraCuota: number;
  ultimaCuota: number;
  cuotaPromedio: number;
  totalIntereses: number;
  totalPagado: number;       // enganche + todas las cuotas
  rentaReferencia: number | null;
  tabla: FilaPago[];
  porAnio: ResumenAnual[];
};

const LIMITES = { tasaAnual: [0, 40], anios: [1, 30] } as const;

function diasDelMes(anio: number, mes0: number): number {
  return new Date(Date.UTC(anio, mes0 + 1, 0)).getUTCDate();
}

function proximoMes(hoy = new Date()): string {
  const a = hoy.getMonth() === 11 ? hoy.getFullYear() + 1 : hoy.getFullYear();
  const m = (hoy.getMonth() + 1) % 12;
  return `${a}-${String(m + 1).padStart(2, '0')}-01`;
}

function enRango(v: unknown, min: number, max: number): boolean {
  return typeof v === 'number' && isFinite(v) && v >= min && v <= max;
}

function validar(e: EntradaCotizacion): void {
  if (e.precio != null) {
    if (!enRango(e.precio, 1000, 1e10)) throw new Error('Valor fuera de rango: precio');
  } else {
    if (!enRango(e.metros, 1, 100000)) throw new Error('Valor fuera de rango: metros');
    if (!enRango(e.precioPorMetro, 1, 1e6)) throw new Error('Valor fuera de rango: precioPorMetro');
  }
  if (e.rentaPorMetro != null && !enRango(e.rentaPorMetro, 0, 10000)) throw new Error('Valor fuera de rango: rentaPorMetro');
  (Object.keys(LIMITES) as (keyof typeof LIMITES)[]).forEach((k) => {
    const v = e[k];
    const [min, max] = LIMITES[k];
    if (!enRango(v, min, max)) {
      throw new Error(`Valor fuera de rango: ${k}`);
    }
  });
  if (e.enganchePct != null && (e.enganchePct < 0 || e.enganchePct >= 100)) {
    throw new Error('El enganche debe estar entre 0 % y 99 %');
  }
}

export function cotizar(e: EntradaCotizacion): Cotizacion {
  validar(e);
  const precio = e.precio ?? (e.metros as number) * (e.precioPorMetro as number);
  const enganche = precio * ((e.enganchePct ?? 0) / 100);
  const financiado = precio - enganche;
  const meses = Math.round(e.anios * 12);
  const abono = financiado / meses;
  const tasa = e.tasaAnual / 100;

  const [a0, m0] = (e.inicio ?? proximoMes()).split('-').map(Number);
  let anio = a0, mes0 = m0 - 1, saldo = financiado;
  const tabla: FilaPago[] = [];

  for (let n = 1; n <= meses; n++) {
    const dias = diasDelMes(anio, mes0);
    const interes = ((saldo * tasa) / 365) * dias;
    const capital = n === meses ? saldo : abono;   // el último mes cierra el saldo exacto
    saldo = Math.max(0, saldo - capital);
    tabla.push({
      numero: n,
      mes: `${anio}-${String(mes0 + 1).padStart(2, '0')}-01`,
      dias, capital, interes, cuota: capital + interes, saldo,
    });
    mes0++;
    if (mes0 === 12) { mes0 = 0; anio++; }
  }

  const totalIntereses = tabla.reduce((s, f) => s + f.interes, 0);
  const totalCuotas = tabla.reduce((s, f) => s + f.cuota, 0);
  const anios = new Map<number, ResumenAnual>();
  tabla.forEach((f) => {
    const y = Number(f.mes.slice(0, 4));
    const r = anios.get(y) ?? { anio: y, capital: 0, interes: 0, total: 0 };
    r.capital += f.capital; r.interes += f.interes; r.total += f.cuota;
    anios.set(y, r);
  });

  return {
    precio, enganche, financiado, meses,
    abonoCapital: abono,
    primeraCuota: tabla[0].cuota,
    ultimaCuota: tabla[tabla.length - 1].cuota,
    cuotaPromedio: totalCuotas / meses,
    totalIntereses,
    totalPagado: enganche + totalCuotas,
    rentaReferencia: e.rentaPorMetro && e.metros ? e.metros * e.rentaPorMetro : null,
    tabla,
    porAnio: [...anios.values()],
  };
}
