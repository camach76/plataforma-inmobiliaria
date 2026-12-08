import { type Respuestas, evaluar } from './motor';

/** Sintonía mínima para contar a un comprador como "en sintonía" con una propiedad. */
export const SINTONIA_ETIQUETA = 75;
/** Cuántos compradores se necesitan para mostrar la etiqueta (así nadie queda identificable). */
export const MINIMO_ETIQUETA = 2;

/** Por propiedad, cuántos compradores tienen Sintonía >= 75. Solo incluye las que llegan al mínimo. */
export function contarSintonias(
  compradores: Respuestas[],
  propiedades: { id: string; respuestas: Respuestas }[],
  tipoCambio: number,
): Record<string, number> {
  const conteo: Record<string, number> = {};
  for (const p of propiedades) {
    let n = 0;
    for (const c of compradores) {
      const r = evaluar(c, p.respuestas, tipoCambio);
      if (r && r.tipo === 'Match' && r.score >= SINTONIA_ETIQUETA) n++;
    }
    if (n >= MINIMO_ETIQUETA) conteo[p.id] = n;
  }
  return conteo;
}
