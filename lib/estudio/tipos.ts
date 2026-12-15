// Tipos del estudio de mercado. Sin código de servidor: se pueden usar en pruebas y en el navegador.

export type MonedaEstudio = 'Q' | 'US$';

/** La propiedad que se estudia. Nunca lleva dirección exacta ni nombre del edificio. */
export type Sujeto = {
  tipo: string;
  zona: string;
  operacion: 'Vender' | 'Rentar' | 'Vender y rentar';
  m2c: number | null; // construcción
  m2t: number | null; // terreno
  dormitorios: number | null;
  banos: number | null;
  parqueos: number | null;
  precio: number | null; // de venta; si solo se renta, la renta mensual
  moneda: MonedaEstudio;
};

export type Comparable = {
  origen: 'propia' | 'web';
  portal: string; // "INMOBO" o el nombre del portal
  url: string | null; // solo los anuncios de portales públicos
  tipo: string;
  zona: string;
  m2: number;
  dormitorios: number | null;
  precio: number; // en la moneda del estudio
  precioM2: number; // en la moneda del estudio
  dias: number | null; // días publicada; null si no hay fecha
  excluido?: boolean; // el equipo lo quitó
};

export type Resultados = {
  modo: 'venta' | 'renta'; // venta: precio por m²; renta: renta mensual por m²
  moneda: MonedaEstudio;
  tipoCambio: number;
  usados: number; // comparables que cuentan (sin los excluidos)
  promedioM2: number | null;
  medianaM2: number | null;
  p25M2: number | null;
  p75M2: number | null;
  sugerido: { minimo: number; recomendado: number; maximo: number } | null;
  posicionPct: number | null; // + por encima del mercado, − por debajo
  posicionTexto: string;
  diasPromedio: number | null;
  diasTexto: string;
  rentaRecomendadaM2: number | null; // lib/inversion.ts, si el sujeto también se renta
  rentaVeredicto: string;
  nota: string; // "Pocos comparables, revisar a mano" u otra
  pocos: boolean;
  propiasUsadas: number;
  webUsadas: number;
  busquedas: number;
};
