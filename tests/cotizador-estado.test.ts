import { describe, expect, it } from 'vitest';
import { estadoDesdeParams, financiamientoDe, paramsDesdeEstado } from '../lib/cotizador-estado';
import type { OpcionFin } from '../lib/financiamiento-reglas';

const banco: OpcionFin = {
  id: 3, entidad: 'Banco Industrial', producto: 'Vivienda', tasaQ: 8.5, tasaUsd: 8.0, tipoCuota: 'fija', plazoMaxAnios: 25,
  enganchePct: 20, incluyeSeguros: false, aplicaA: ['vivienda'], nota: null, fuenteUrl: null, verificado: '2026-12-08',
};

describe('estado del cotizador', () => {
  it('con un banco la tasa y el tipo de cuota son los del banco, en la moneda de la propiedad', () => {
    const e = estadoDesdeParams({ fin: 'b3' }, [banco], 'US$', '2026-01', true);
    const f = financiamientoDe(e, [banco]);
    expect(f.tipo).toBe('banco');
    expect(f.tasa).toBe(8.0);
    expect(f.tipoCuota).toBe('fija');
  });
  it('no deja pasar del plazo máximo ni bajar del enganche mínimo del banco', () => {
    const e = estadoDesdeParams({ fin: 'b3', anios: '30', eng: '5' }, [banco], 'Q', '2026-01', true);
    expect(e.anios).toBe(25);
    expect(e.enganchePct).toBe(20);
  });
  it('una opción que no existe o sin tasa en esa moneda cae en la primera disponible', () => {
    const sinUsd = { ...banco, tasaUsd: null };
    const e = estadoDesdeParams({ fin: 'b3' }, [sinUsd], 'US$', '2026-01', true);
    expect(e.fin).toBe('privado'); // el banco no ofrece dólares: pasa a préstamo privado
    expect(financiamientoDe(e, [sinUsd]).tipo).toBe('privado');
  });
  it('la moneda del crédito arranca en la de la propiedad y el cliente la puede cambiar: cada una usa su tasa', () => {
    const a = estadoDesdeParams({ fin: 'b3' }, [banco], 'US$', '2026-01', true);
    expect(a.mc).toBe('US$');
    expect(financiamientoDe(a, [banco]).tasa).toBe(8.0);
    const b = estadoDesdeParams({ fin: 'b3', mc: 'Q' }, [banco], 'US$', '2026-01', true);
    expect(b.mc).toBe('Q');
    expect(financiamientoDe(b, [banco]).tasa).toBe(8.5);
  });
  it('un banco solo en quetzales (como el FHA) no se puede elegir en dólares', () => {
    const fha = { ...banco, id: 9, entidad: 'FHA', tasaUsd: null };
    const e = estadoDesdeParams({ fin: 'b9', mc: 'US$' }, [fha, banco], 'Q', '2026-01', true);
    expect(e.fin).toBe('b3'); // cae al primer banco que sí ofrece dólares
    const q = estadoDesdeParams({ fin: 'b9', mc: 'Q' }, [fha, banco], 'Q', '2026-01', true);
    expect(q.fin).toBe('b9');
  });
  it('ida y vuelta por el link', () => {
    const a = estadoDesdeParams({ tab: 'negocio', fin: 'privado', tasa: '11', cuota: 'decreciente', anios: '12', eng: '35', mant: '500', otros: '120', vac: '2', adm: '8', compra: '3', plus: '4', renta: '21.5' }, [banco], 'US$', '2026-01', true);
    const b = estadoDesdeParams(Object.fromEntries(new URLSearchParams(paramsDesdeEstado(a))), [banco], 'US$', '2026-01', true);
    expect(b).toEqual(a);
    expect(a.rentaM2).toBe(21.5);
  });
  it('sin m² de construcción no abre la pestaña de negocio', () => {
    expect(estadoDesdeParams({ tab: 'negocio' }, [], 'US$', '2026-01', false).tab).toBe('vivir');
  });
});
