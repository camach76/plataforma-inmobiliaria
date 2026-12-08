import { describe, expect, it } from 'vitest';
import { cotizarCuotas } from '../lib/cuotas';
import { categoriaDe, opcionesPara, type OpcionFin } from '../lib/financiamiento-reglas';

describe('cuotas', () => {
  it('cuota fija: todas iguales y cierra en cero (coincide con la pizarra: 3,483.25)', () => {
    const c = cotizarCuotas({ precio: 400000, enganchePct: 25, tasaAnual: 7, anios: 10, inicio: '2026-01-01', tipoCuota: 'fija' });
    expect(c.primeraCuota).toBeCloseTo(3483.25, 2);
    expect(c.ultimaCuota).toBeCloseTo(3483.25, 2);
    expect(c.tabla[119].saldo).toBe(0);
    expect(c.totalPagado).toBeCloseTo(100000 + 3483.25 * 120, -1);
  });
  it('cuota decreciente: baja cada mes', () => {
    const c = cotizarCuotas({ precio: 400000, enganchePct: 25, tasaAnual: 7, anios: 10, inicio: '2026-01-01', tipoCuota: 'decreciente' });
    expect(c.primeraCuota).toBeGreaterThan(c.ultimaCuota);
  });
});

const o = (aplicaA: string[], tasaQ: number | null, tasaUsd: number | null): OpcionFin => ({
  id: 1, entidad: 'X', producto: 'Y', tasaQ, tasaUsd, tipoCuota: 'fija', plazoMaxAnios: 20, enganchePct: 20,
  incluyeSeguros: false, aplicaA, nota: null, fuenteUrl: null, verificado: '2026-12-08',
});

describe('opciones de financiamiento', () => {
  it('clasifica los tipos', () => {
    expect(categoriaDe('Casa en condominio')).toBe('vivienda');
    expect(categoriaDe('Apartamento')).toBe('vivienda');
    expect(categoriaDe('Terreno')).toBe('terreno');
    expect(categoriaDe('Local u oficina')).toBe('comercial');
    expect(categoriaDe('Finca')).toBe('comercial');
  });
  it('filtra por tipo y por tasa en la moneda', () => {
    const lista = [o(['vivienda'], 7, null), o(['vivienda'], null, 8), o(['terreno'], 9, 9)];
    expect(opcionesPara(lista, 'Casa', 'Q')).toHaveLength(1);
    expect(opcionesPara(lista, 'Casa', 'US$')).toHaveLength(1);
    expect(opcionesPara(lista, 'Terreno', 'US$')).toHaveLength(1);
    expect(opcionesPara(lista, 'Finca', 'US$')).toHaveLength(0);
  });
});
