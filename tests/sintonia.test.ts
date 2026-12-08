import { describe, expect, it } from 'vitest';
import casos from '../referencia/casos-de-prueba.json';
import { type Respuestas, evaluar, etiquetaTipo } from '../lib/sintonia';

type Esperado = { comprador: number; propiedad: number; resultado: null | { score: number; tipo: string; explicacion: string } };

describe('Motor de Sintonía (idéntico a la referencia)', () => {
  for (const e of casos.esperado as Esperado[]) {
    const c = casos.compradores[e.comprador] as Respuestas;
    const p = casos.propiedades[e.propiedad] as Respuestas;
    const nombre = `${c['Nombre completo']} vs ${p['Nombre completo']} (${p['Zona o municipio']})`;
    it(nombre, () => {
      // los casos de referencia se probaron con tipo de cambio 7.7
      expect(evaluar(c, p, 7.7)).toEqual(e.resultado);
    });
  }

  it('da exactamente 87, 62 casi, 76 y 85', () => {
    const r = (c: number, p: number) => evaluar(casos.compradores[c] as Respuestas, casos.propiedades[p] as Respuestas, 7.7);
    expect([r(0, 0)?.score, r(0, 1)?.score, r(1, 2)?.score, r(2, 3)?.score]).toEqual([87, 62, 76, 85]);
    expect(r(0, 1)?.tipo).toBe('Casi match');
  });

  it('en pantalla se llama Sintonía y Casi sintonía', () => {
    expect(etiquetaTipo('Match')).toBe('Sintonía');
    expect(etiquetaTipo('Casi match')).toBe('Casi sintonía');
  });
});
