import { describe, expect, it } from 'vitest';
import casos from '../referencia/casos-de-prueba.json';
import { type Respuestas } from '../lib/sintonia';
import { contarSintonias } from '../lib/sintonia/conteo';

const c = casos.compradores as Respuestas[];
const p = casos.propiedades as Respuestas[];

describe('etiqueta "N compradores en sintonía"', () => {
  it('cuenta solo Sintonía de 75 o más y no muestra si hay menos de 2', () => {
    // propiedad 0: comprador 0 da 87. Un solo comprador => no se muestra.
    expect(contarSintonias([c[0]], [{ id: 'A', respuestas: p[0] }], 7.7)).toEqual({});
    // El mismo comprador dos veces (ambos 87) => 2.
    expect(contarSintonias([c[0], c[0]], [{ id: 'A', respuestas: p[0] }], 7.7)).toEqual({ A: 2 });
  });
  it('un "casi" (62) no cuenta', () => {
    expect(contarSintonias([c[0], c[0], c[0]], [{ id: 'B', respuestas: p[1] }], 7.7)).toEqual({});
  });
  it('no devuelve nombres ni datos: solo números', () => {
    const r = contarSintonias([c[0], c[0]], [{ id: 'A', respuestas: p[0] }], 7.7);
    expect(Object.values(r).every((n) => typeof n === 'number')).toBe(true);
  });
});
