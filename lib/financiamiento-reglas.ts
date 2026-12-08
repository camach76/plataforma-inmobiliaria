/** Reglas puras del financiamiento (sin base de datos), para usar en servidor y navegador. */

export type Categoria = 'vivienda' | 'terreno' | 'comercial';
export type MonedaProp = 'US$' | 'Q';

export type OpcionFin = {
  id: number;
  entidad: string;
  producto: string;
  tasaQ: number | null;
  tasaUsd: number | null;
  tipoCuota: 'fija' | 'decreciente';
  plazoMaxAnios: number;
  enganchePct: number; // mínimo
  incluyeSeguros: boolean;
  aplicaA: string[];
  nota: string | null;
  fuenteUrl: string | null;
  verificado: string; // AAAA-MM-DD
};

export function categoriaDe(tipo: string): Categoria {
  if (tipo === 'Terreno') return 'terreno';
  if (tipo === 'Local u oficina' || tipo === 'Finca') return 'comercial';
  return 'vivienda'; // Casa, Casa en condominio, Apartamento y lo demás
}

export const tasaDe = (o: OpcionFin, moneda: MonedaProp): number | null => (moneda === 'Q' ? o.tasaQ : o.tasaUsd);

/** Las opciones que aplican al tipo de propiedad y ofrecen crédito en alguna de las dos monedas. */
export function opcionesDelTipo(opciones: OpcionFin[], tipo: string): OpcionFin[] {
  const cat = categoriaDe(tipo);
  return opciones.filter((o) => o.aplicaA.includes(cat) && (o.tasaQ != null || o.tasaUsd != null));
}

export function fechaCorta(iso: string): string {
  const [a, m, d] = iso.slice(0, 10).split('-');
  return `${d}/${m}/${a}`;
}
