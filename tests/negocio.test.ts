import { describe, expect, it } from 'vitest';
import { type EstadoCot, cambiarMoneda, estadoDesdeParams, financiamientoDe } from '../lib/cotizador-estado';
import type { OpcionFin } from '../lib/financiamiento-reglas';
import { convertir } from '../lib/moneda';
import { calcularNegocio, mercadoEnMoneda } from '../lib/negocio';

const TC = 7.64;
const PRECIO_USD = 600000;
const METROS = 300;
const estudio = { estado: 'listo' as const, comparables: 5, minM2Usd: 10, maxM2Usd: 20, medianaM2Usd: 14 };

// Préstamo privado: la misma tasa en las dos monedas, para que el retorno sea comparable.
const base = (): EstadoCot => ({
  ...estadoDesdeParams({ fin: 'privado', tasa: '9', cuota: 'fija', anios: '20', eng: '30', mc: 'US$' }, [], 'US$', '2027-01', true),
  mantenimiento: 500, otros: 120, mesesVacios: 1, admPct: 8, compraPct: 3, plusvaliaPct: 4, rentaM2: 14,
});

function correr(e: EstadoCot) {
  const fin = financiamientoDe(e, []);
  return calcularNegocio({ precioPropiedad: PRECIO_USD, monedaPropiedad: 'US$', tc: TC, metros: METROS, e, fin, estudio });
}

describe('Como negocio al cambiar de moneda', () => {
  const usd = base();
  const q = cambiarMoneda(usd, 'Q', TC);

  it('convierte lo que escribió el cliente y no toca los porcentajes', () => {
    expect(q.mc).toBe('Q');
    expect(q.mantenimiento).toBe(Math.round(500 * TC)); // ≈ Q3,820
    expect(q.otros).toBe(Math.round(120 * TC));
    expect(q.rentaM2).toBeCloseTo(14 * TC, 1); // ≈ Q107
    expect([q.enganchePct, q.admPct, q.compraPct, q.plusvaliaPct, q.mesesVacios, q.anios]).toEqual([30, 8, 3, 4, 1, 20]);
  });

  it('todos los montos se convierten y el retorno y el semáforo no cambian', () => {
    const d = correr(usd), n = correr(q);
    expect(d.a && n.a).toBeTruthy();
    const A = d.a!, B = n.a!;
    for (const k of ['cuota', 'gastosMensuales', 'rentaMensual', 'flujoMensual', 'inversionInicial', 'valorFuturo', 'rentaEquilibrioM2'] as const) {

      expect(Math.abs(B[k] / (A[k] * TC) - 1)).toBeLessThan(0.002);
    }
    expect(B.retornoEfectivoPct).toBeCloseTo(A.retornoEfectivoPct, 1);
    expect(B.semaforo).toBe(A.semaforo);
    expect(B.porAnio).toHaveLength(A.porAnio.length);
    expect(Math.abs(B.porAnio[0].interes / (A.porAnio[0].interes * TC) - 1)).toBeLessThan(0.002);
  });

  it('también la renta recomendada y la franja del mercado', () => {
    const d = correr({ ...usd, rentaM2: null }), n = correr({ ...q, rentaM2: null });
    expect(n.rec!.rentaRecomendadaM2 / (d.rec!.rentaRecomendadaM2 * TC)).toBeCloseTo(1, 2);
    expect(mercadoEnMoneda(estudio, 'Q', TC)!.minM2).toBeCloseTo(10 * TC, 8);
    expect(mercadoEnMoneda(estudio, 'Q', TC)!.maxM2).toBeCloseTo(20 * TC, 8);
  });

  it('de quetzales de regreso a dólares queda igual que al principio', () => {
    const vuelta = cambiarMoneda(q, 'US$', TC);
    expect(vuelta.mantenimiento).toBe(500);
    expect(vuelta.otros).toBe(120);
    expect(vuelta.rentaM2).toBeCloseTo(14, 1);
    const a = correr(usd).a!, b = correr(vuelta).a!;
    expect(b.retornoEfectivoPct).toBeCloseTo(a.retornoEfectivoPct, 1);
    expect(b.semaforo).toBe(a.semaforo);
    expect(b.flujoMensual).toBeCloseTo(a.flujoMensual, -1);
  });

  it('con la renta sugerida (sin escribir) el resultado también es el mismo en las dos monedas', () => {
    const a = correr({ ...usd, rentaM2: null }).a!, b = correr({ ...q, rentaM2: null }).a!;
    expect(b.retornoEfectivoPct).toBeCloseTo(a.retornoEfectivoPct, 1);
    expect(b.semaforo).toBe(a.semaforo);
  });
});

describe('la tasa del banco sigue a la moneda del crédito', () => {
  const banco: OpcionFin = {
    id: 3, entidad: 'Banco', producto: 'Vivienda', tasaQ: 8.5, tasaUsd: 7.2, tipoCuota: 'fija', plazoMaxAnios: 25, enganchePct: 20,
    incluyeSeguros: false, aplicaA: ['vivienda'], nota: null, fuenteUrl: null, verificado: '2026-12-08',
  };
  it('tasa_usd en dólares y tasa_q en quetzales', () => {
    const e = estadoDesdeParams({ fin: 'b3', tab: 'negocio', mc: 'US$' }, [banco], 'US$', '2027-01', true);
    expect(financiamientoDe(e, [banco]).tasa).toBe(7.2);
    expect(financiamientoDe(cambiarMoneda(e, 'Q', TC), [banco]).tasa).toBe(8.5);
  });
});
