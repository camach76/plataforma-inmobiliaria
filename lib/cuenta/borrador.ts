// Código puro: guarda el formulario /vender en el navegador antes de ir a Google y lo devuelve al volver.

export const LLAVE_BORRADOR = 'inmobo-borrador-vender';
export const LLAVE_BORRADOR_VIEJA = 'atrio-borrador-vender'; // nombre de antes del cambio de marca: se lee una vez y se pasa al nuevo
export const VIDA_BORRADOR_MS = 2 * 60 * 60 * 1000; // 2 horas

export type AlmacenSimple = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export type Borrador = {
  respuestas: Record<string, unknown>;
  textos: Record<string, string>;
  paso: number;
};

type Guardado = Borrador & { guardado: number };

export function guardarBorrador(almacen: AlmacenSimple, b: Borrador, ahora = Date.now()): boolean {
  try {
    const g: Guardado = { ...b, guardado: ahora };
    almacen.setItem(LLAVE_BORRADOR, JSON.stringify(g));
    return true;
  } catch {
    return false;
  }
}

/** Devuelve el borrador si existe y no venció; si venció o está dañado, lo borra y da null. */
export function leerBorrador(almacen: AlmacenSimple, ahora = Date.now()): Borrador | null {
  try {
    const crudo = almacen.getItem(LLAVE_BORRADOR) ?? almacen.getItem(LLAVE_BORRADOR_VIEJA);
    try { almacen.removeItem(LLAVE_BORRADOR_VIEJA); } catch { /* nada */ }
    if (!crudo) return null;
    const g = JSON.parse(crudo) as Partial<Guardado>;
    const bueno = g && typeof g === 'object' && g.respuestas && typeof g.respuestas === 'object' && !Array.isArray(g.respuestas)
      && typeof g.guardado === 'number' && ahora - g.guardado >= 0 && ahora - g.guardado <= VIDA_BORRADOR_MS;
    if (!bueno) { almacen.removeItem(LLAVE_BORRADOR); return null; }
    const paso = Number.isInteger(g.paso) && (g.paso as number) >= 0 ? (g.paso as number) : 0;
    return { respuestas: g.respuestas as Record<string, unknown>, textos: (g.textos ?? {}) as Record<string, string>, paso };
  } catch {
    try { almacen.removeItem(LLAVE_BORRADOR); } catch { /* nada */ }
    return null;
  }
}

export function borrarBorrador(almacen: AlmacenSimple): void {
  try { almacen.removeItem(LLAVE_BORRADOR); almacen.removeItem(LLAVE_BORRADOR_VIEJA); } catch { /* nada */ }
}
