export const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
export const mesTexto = (m: string) => `${MESES[Number(m.slice(5, 7)) - 1]} ${m.slice(0, 4)}`;
export const fmt = (n: number, dec = 0) => n.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });

export type PropiedadCot = { id: string; tipo: string; zona: string; moneda: 'US$' | 'Q'; precio: number; m2: number | null };

export type EstudioCot = {
  estado: 'en curso' | 'listo' | 'error' | null;
  frases: string[];
  comparables: number;
  minM2Usd: number | null;
  maxM2Usd: number | null;
  medianaM2Usd: number | null;
};
