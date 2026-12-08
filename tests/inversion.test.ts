import { describe, expect, it } from 'vitest';
import { analizarInversion, recomendarRenta } from '../lib/inversion';

// Ejemplo de la pizarra: US$400,000, 200 m², enganche US$100,000, 7 % a 10 años, mantenimiento US$500
const base = { precio: 400000, metros: 200, enganche: 100000, tasaAnual: 7, anios: 10, mantenimiento: 500, rentaM2: 14 };

describe('análisis de inversión', () => {
  const a = analizarInversion(base);

  it('calcula precio por m² y cuota fija', () => {
    expect(a.precioM2).toBe(2000);
    expect(a.financiado).toBe(300000);
    expect(a.cuota).toBeCloseTo(3483.25, 2);
    expect(a.gastosMensuales).toBeCloseTo(3983.25, 2);
  });

  it('calcula la renta de equilibrio y la sugerida', () => {
    expect(a.rentaEquilibrioM2).toBeCloseTo(19.92, 2);
    expect(a.rentaSugeridaM2).toBe(23);
    expect(analizarInversion({ ...base, rentaM2: a.rentaEquilibrioM2 }).flujoMensual).toBeCloseTo(0, 6);
  });

  it('a US$14 por m² no se paga sola y dice qué enganche haría falta', () => {
    expect(a.flujoMensual).toBeCloseTo(-1183.25, 2);
    expect(a.semaforo).toBe('no rentable');
    expect(a.engancheNecesario).toBeCloseTo(201909.39, 1);
    expect(analizarInversion({ ...base, enganche: a.engancheNecesario as number }).flujoMensual).toBeCloseTo(0, 4);
  });

  it('descuenta vacancia y administración, y suma gastos de compra', () => {
    const c = analizarInversion({ ...base, rentaM2: 20, vacanciaPct: 8, administracionPct: 5, gastosCompraPct: 3, plusvaliaPct: 4 });
    expect(c.rentaEquilibrioM2).toBeCloseTo(22.79, 2);
    expect(c.inversionInicial).toBe(112000);
    expect(c.valorFuturo).toBeCloseTo(592097.71, 1);
  });

  it('también funciona con cuota decreciente (como el Excel)', () => {
    const d = analizarInversion({ ...base, tipoCuota: 'decreciente' });
    expect(d.cuota).toBeCloseTo(4283.56, 2);
    expect(d.porAnio).toHaveLength(10);
  });

  it('rechaza un enganche mayor que el precio', () => {
    expect(() => analizarInversion({ ...base, enganche: 500000 })).toThrow();
  });
});

describe('recomendación de renta', () => {
  it('sin datos de mercado usa la sugerida', () => {
    expect(recomendarRenta(base, null)).toEqual({ rentaRecomendadaM2: 23, veredicto: 'sin datos de mercado', engancheParaMercado: null });
  });
  it('si el mercado paga lo necesario, recomienda dentro del rango', () => {
    const r = recomendarRenta(base, { minM2: 18, maxM2: 26, medianaM2: 21, comparables: 8 });
    expect(r.rentaRecomendadaM2).toBe(23);
    expect(r.veredicto).toBe('se paga sola a precio de mercado');
  });
  it('si el mercado paga menos, recomienda la mediana y el enganche necesario', () => {
    const r = recomendarRenta(base, { minM2: 12, maxM2: 16, medianaM2: 14, comparables: 6 });
    expect(r.rentaRecomendadaM2).toBe(14);
    expect(r.veredicto).toBe('solo arriba del mercado');
    expect(r.engancheParaMercado).toBeCloseTo(201909.39, 1);
  });
});
