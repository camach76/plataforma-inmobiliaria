import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { LLAVE_BORRADOR, LLAVE_BORRADOR_VIEJA, leerBorrador } from '@/lib/cuenta/borrador';
import { esExclusiva, esOpcionExclusiva } from '@/lib/formularios';
import { nombreDeMarca } from '@/lib/formato';

function archivos(dir: string, sal: string[] = []): string[] {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (['node_modules', '.next', '.git', 'inmobo', 'referencia', 'tests'].includes(n)) continue;
    if (statSync(p).isDirectory()) archivos(p, sal);
    else if (/\.(tsx?|css|md|sql|json|svg)$/.test(n) && !/tsbuildinfo|package-lock/.test(n)) sal.push(p);
  }
  return sal;
}

describe('Marca INMOBO', () => {
  it('la variable vieja o vacía igual muestra INMOBO', () => {
    for (const v of [undefined, '', 'ATRIO', 'atrio', 'CONSULT-US', 'Consult Us']) expect(nombreDeMarca(v)).toBe('INMOBO');
    expect(nombreDeMarca('INMOBO')).toBe('INMOBO');
  });
  it('las exclusivas guardadas con el nombre viejo siguen contando como exclusivas', () => {
    expect(esOpcionExclusiva('Exclusiva INMOBO')).toBe(true);
    expect(esOpcionExclusiva('Exclusiva ATRIO')).toBe(true);
    expect(esOpcionExclusiva('Abierta al público')).toBe(false);
    expect(esExclusiva({ '¿Cómo quiere publicar su propiedad?': 'Exclusiva ATRIO' })).toBe(true);
  });
  it('el borrador guardado con la clave vieja se recupera y se pasa a la nueva', () => {
    const m = new Map<string, string>();
    const alm = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
    alm.setItem(LLAVE_BORRADOR_VIEJA, JSON.stringify({ respuestas: { a: 1 }, textos: {}, paso: 2, guardado: Date.now() }));
    expect(leerBorrador(alm)?.paso).toBe(2);
    expect(m.has(LLAVE_BORRADOR_VIEJA)).toBe(false);
    expect(LLAVE_BORRADOR).toBe('inmobo-borrador-vender');
  });
  it('no queda "ATRIO" ni "CONSULT-US" en el código ni en los textos (solo en lo que lee datos viejos)', () => {
    const permitido = ['lib/formato.ts', 'lib/formularios.ts', 'lib/propietario.ts', 'lib/panel/datos.ts', 'lib/estudio/calculo.ts', 'lib/cuenta/borrador.ts', 'lib/cuenta/eventos-puro.ts', 'components/precalificacion/Precalificacion.tsx'];
    const malos = archivos('.').filter((f) => !permitido.includes(f.replace(/\\/g, '/').replace(/^\.\//, '')))
      .filter((f) => /atrio|consult[- ]?us/i.test(readFileSync(f, 'utf8')));
    expect(malos).toEqual([]);
  });
});
