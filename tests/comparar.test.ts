import { describe, expect, it } from 'vitest';
import { compararOpciones } from '../lib/comparar';
import type { OpcionFin } from '../lib/financiamiento-reglas';

const base = { tipoCuota: 'fija' as const, plazoMaxAnios: 25, enganchePct: 20, incluyeSeguros: false, aplicaA: ['vivienda'], nota: null, fuenteUrl: null, verificado: '2026-12-08' };
const bi: OpcionFin = { ...base, id: 1, entidad: 'Banco A', producto: 'Vivienda', tasaQ: 9, tasaUsd: 7 };
const fha: OpcionFin = { ...base, id: 2, entidad: 'FHA', producto: 'Vivienda', tasaQ: 6, tasaUsd: null };
const args = { precio: 600000, monedaPrecio: 'US$' as const, tc: 7.6, anios: 20, enganchePct: 20, inicio: '2027-01' };

describe('comparador de opciones', () => {
  it('usa la tasa de cada moneda y no inventa dólares para el FHA', () => {
    const f = compararOpciones({ ...args, opciones: [bi, fha], vista: 'Q' });
    expect(f.map((x) => `${x.entidad} ${x.moneda} ${x.tasa}`).sort()).toEqual(['Banco A Q 9', 'Banco A US$ 7', 'FHA Q 6']);
  });
  it('ordena de menor a mayor cuota, todo en la moneda que se ve', () => {
    const f = compararOpciones({ ...args, opciones: [bi, fha], vista: 'Q' });
    const cuotas = f.map((x) => x.cuota);
    expect(cuotas).toEqual([...cuotas].sort((a, b) => a - b));
    expect(f[0].entidad).toBe('FHA'); // 6 % es la más barata
  });
  it('la misma fila en la otra moneda es el mismo monto convertido', () => {
    const q = compararOpciones({ ...args, opciones: [bi], vista: 'Q' }).find((x) => x.moneda === 'US$')!;
    const u = compararOpciones({ ...args, opciones: [bi], vista: 'US$' }).find((x) => x.moneda === 'US$')!;
    expect(q.cuota).toBeCloseTo(u.cuota * 7.6, 6);
    expect(q.intereses).toBeCloseTo(u.intereses * 7.6, 6);
  });
  it('respeta el plazo máximo del banco', () => {
    const f = compararOpciones({ ...args, anios: 30, opciones: [bi], vista: 'US$' });
    expect(f.every((x) => x.anios === 25)).toBe(true);
  });
});
