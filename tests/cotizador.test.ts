import { describe, expect, it } from 'vitest';
import { cotizar } from '../lib/cotizador';
import excel from '../referencia/cotizador/referencia-excel.json';

// Febreros donde el Excel tiene mal los días (2027 no es bisiesto; 2028 y 2032 sí lo son).
const FEBREROS_DEL_EXCEL = ['2027-02-01', '2028-02-01', '2032-02-01'];

describe('cotizador (réplica de formato_compra_bodega.xlsx)', () => {
  const c = cotizar({ metros: 300, precioPorMetro: 1900, tasaAnual: 8, anios: 10, inicio: '2025-01-01', rentaPorMetro: 12 });

  it('calcula precio, abono, renta y plazo como el Excel', () => {
    expect(c.precio).toBe(570000);
    expect(c.abonoCapital).toBe(4750);
    expect(c.rentaReferencia).toBe(3600);
    expect(c.tabla).toHaveLength(120);
    expect(c.primeraCuota).toBeCloseTo(8622.88, 2);
    expect(c.ultimaCuota).toBeCloseTo(4782.27, 2);
    expect(c.tabla[119].saldo).toBe(0);
  });

  it('coincide mes a mes con el Excel, salvo los febreros que el Excel cuenta mal', () => {
    (excel as { fecha: string; cuota: number; saldo: number }[]).forEach((fila, i) => {
      if (FEBREROS_DEL_EXCEL.includes(fila.fecha)) return;
      expect(c.tabla[i].mes).toBe(fila.fecha);
      expect(c.tabla[i].cuota).toBeCloseTo(fila.cuota, 2);
      expect(c.tabla[i].saldo).toBeCloseTo(fila.saldo, 2);
    });
  });

  it('acepta precio total y enganche', () => {
    const r = cotizar({ precio: 570000, enganchePct: 20, tasaAnual: 8, anios: 10, inicio: '2026-01-01' });
    expect(r.enganche).toBe(114000);
    expect(r.financiado).toBe(456000);
    expect(r.primeraCuota).toBeCloseTo(6898.3, 1);
  });

  it('rechaza valores fuera de rango', () => {
    expect(() => cotizar({ metros: 0, precioPorMetro: 1900, tasaAnual: 8, anios: 10 })).toThrow();
    expect(() => cotizar({ precio: 500000, tasaAnual: 8, anios: 50 })).toThrow();
  });
});
