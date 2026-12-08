import { describe, expect, it } from 'vitest';
import { calcularEstadisticas, extraerObjeto, mediana } from '../lib/inversion/estadisticas';

const D = ['encuentra24.com'];
const a = (o: Record<string, unknown>) => ({ url: 'https://www.encuentra24.com/x' + Math.random(), fuente: 'Encuentra24', titulo: 't', renta_mensual: 3000, moneda: 'US$', m2: 150, ...o });

describe('estudio de mercado de rentas', () => {
  it('calcula mínimo, máximo y mediana por m² en el código', () => {
    const r = calcularEstadisticas([a({ renta_mensual: 3000 }), a({ renta_mensual: 4500 }), a({ renta_mensual: 3750 })], D, 7.7);
    expect(r.comparables).toHaveLength(3);
    expect(r.minM2).toBe(20);
    expect(r.maxM2).toBe(30);
    expect(r.medianaM2).toBe(25);
  });
  it('convierte quetzales a dólares con el tipo de cambio', () => {
    const r = calcularEstadisticas([a({ renta_mensual: 23100, moneda: 'Q' })], D, 7.7);
    expect(r.comparables[0].rentaM2Usd).toBe(20);
  });
  it('descarta sin m², sin renta, repetidos, de otros dominios y absurdos', () => {
    const u = 'https://www.encuentra24.com/igual';
    const r = calcularEstadisticas([
      a({ m2: undefined }), a({ renta_mensual: 0 }), a({ url: u }), a({ url: u }),
      a({ url: 'https://otro-sitio.com/a' }), a({ renta_mensual: 9000000 }), 'basura', null,
    ], D, 7.7);
    expect(r.comparables).toHaveLength(1);
  });
  it('sin anuncios no inventa cifras', () => {
    expect(calcularEstadisticas([], D, 7.7)).toEqual({ comparables: [], minM2: null, maxM2: null, medianaM2: null });
  });
  it('mediana y extracción de JSON', () => {
    expect(mediana([1, 2, 3, 10])).toBe(2.5);
    expect(extraerObjeto('texto ```json\n{"anuncios":[],"mercado":["a"]}\n``` fin')).toEqual({ anuncios: [], mercado: ['a'] });
    expect(extraerObjeto('nada')).toBeNull();
  });
});
