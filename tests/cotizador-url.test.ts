import { describe, expect, it } from 'vitest';
import { estadoDesdeParams, estadoInicial, paramsDesdeEstado } from '../lib/cotizador-url';

describe('cotizador: link con valores', () => {
  it('sin parámetros usa los valores del Excel', () => {
    const e = estadoDesdeParams({}, '2026-01');
    expect(e).toEqual(estadoInicial('2026-01'));
    expect(e.metros).toBe(300);
    expect(e.precioPorMetro).toBe(1900);
  });
  it('desde la ficha: precio total y moneda, sin renta', () => {
    const e = estadoDesdeParams({ precio: '850000', moneda: 'GTQ' }, '2026-01');
    expect(e.modo).toBe('total');
    expect(e.precio).toBe(850000);
    expect(e.moneda).toBe('Q');
    expect(e.rentaPorMetro).toBeNull();
  });
  it('ida y vuelta', () => {
    const a = { ...estadoInicial('2027-03'), modo: 'total' as const, precio: 700000, enganchePct: 20, tasaAnual: 9.5, anios: 15 };
    const b = estadoDesdeParams(Object.fromEntries(new URLSearchParams(paramsDesdeEstado(a))), '2026-01');
    expect(b).toEqual(a);
  });
  it('ignora valores absurdos', () => {
    const e = estadoDesdeParams({ tasa: '999', anios: 'abc', enganche: '100', inicio: 'x' }, '2026-01');
    expect(e.tasaAnual).toBe(8);
    expect(e.anios).toBe(10);
    expect(e.enganchePct).toBe(0);
    expect(e.inicio).toBe('2026-01');
  });
});
