import { describe, expect, it } from 'vitest';
import { aMoneda, convertir, cortoEn, fechaLarga, notaTipoCambio, tcTexto, verMonto } from '../lib/moneda';

describe('conversión de monedas', () => {
  it('de dólares a quetzales y de vuelta', () => {
    expect(convertir(600000, 'US$', 'Q', 7.6406)).toBeCloseTo(4584360, 0);
    expect(convertir(4584360, 'Q', 'US$', 7.6406)).toBeCloseTo(600000, 0);
  });
  it('a la misma moneda no cambia nada', () => {
    expect(convertir(123.45, 'Q', 'Q', 7.7)).toBe(123.45);
    expect(convertir(123.45, 'US$', 'US$', 7.7)).toBe(123.45);
  });
  it('ida y vuelta devuelve lo mismo', () => {
    expect(convertir(convertir(2500, 'US$', 'Q', 7.6518), 'Q', 'US$', 7.6518)).toBeCloseTo(2500, 8);
  });
});

describe('cómo se ve un monto', () => {
  it('en su propia moneda, tal cual', () => {
    expect(verMonto('US$', 600000, 'US$', 7.64)).toEqual({ principal: 'US$ 600,000', original: null });
  });
  it('en la otra moneda: convertido con ≈ y el precio original debajo', () => {
    expect(verMonto('US$', 600000, 'Q', 7.6406)).toEqual({ principal: '≈ Q 4,584,360', original: 'US$ 600,000' });
    expect(verMonto('Q', 4584360, 'US$', 7.6406).principal).toBe('≈ US$ 600,000');
  });
  it('sin precio dice Consultar', () => {
    expect(verMonto('Q', null, 'US$', 7.7).principal).toBe('Consultar');
  });
  it('montos cortos', () => {
    expect(cortoEn('Q', 1.5e6)).toBe('Q 1.5 M');
    expect(cortoEn('US$', 75000)).toBe('US$ 75 mil');
  });
  it('moneda desconocida cuenta como dólares, Q como quetzales', () => {
    expect(aMoneda('Q')).toBe('Q');
    expect(aMoneda('US$')).toBe('US$');
  });
});

describe('nota del tipo de cambio', () => {
  it('lleva la fecha y el valor', () => {
    expect(fechaLarga('2026-12-08')).toBe('8 de diciembre de 2026');
    expect(tcTexto(7.64)).toBe('7.64');
    expect(tcTexto(7.6518)).toBe('7.6518');
    expect(notaTipoCambio({ valor: 7.64, fecha: '2026-12-08', origen: 'banguat' }))
      .toBe('Tipo de cambio de referencia Banguat del 8 de diciembre de 2026: Q7.64 por US$1');
  });
});
