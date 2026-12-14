// Código puro: lo que SÍ puede ver un cliente con sesión de una propiedad exclusiva.
// Nunca: nombre del edificio o condominio, dirección, precio exacto, datos del propietario ni las respuestas completas.

export type FilaExclusiva = {
  id: string;
  tipo: string | null;
  zona: string | null;
  operacion: string | null;
  moneda: string | null;
  precio: number | null;
  precio_renta?: number | null;
  moneda_renta?: string | null;
  dormitorios: number | null;
  m2_construccion: number | null;
};

/** Columnas que se leen. A propósito NO están condominio, respuestas ni datos del propietario. */
export const COLUMNAS_EXCLUSIVA = 'id, tipo, zona, operacion, moneda, precio, precio_renta, moneda_renta, dormitorios, m2_construccion';

export type TarjetaExclusiva = {
  id: string;
  tipo: string;
  zona: string;
  dormitorios: number | null;
  m2: number | null;
  rango: string; // "US$ 450,000 – 500,000"
  rangoRenta: string; // "Q 8,000 – 9,000 / mes", solo si también se renta
  foto: string | null;
};

const coma = (n: number) => Math.round(n).toLocaleString('en-US');

/**
 * Rango redondeado que contiene al precio sin decirlo. El escalón es la mitad de la potencia de 10 del precio
 * (470,000 → escalón 50,000 → 450,000 – 500,000). Si el precio cae justo en un escalón, el rango lo deja al centro.
 */
export function rangoPrecio(precio: number, moneda: string, sufijo = ''): string {
  const m = /US/i.test(moneda) ? 'US$' : 'Q';
  if (!Number.isFinite(precio) || precio <= 0) return '';
  const escalon = Math.pow(10, Math.floor(Math.log10(precio))) / 2;
  const resto = precio % escalon;
  const bajo = resto === 0 ? precio - escalon : precio - resto;
  const alto = resto === 0 ? precio + escalon : bajo + escalon;
  return `${m} ${coma(bajo)} – ${coma(alto)}${sufijo}`;
}

export function aTarjetaExclusiva(f: FilaExclusiva, foto: string | null): TarjetaExclusiva {
  const venta = f.operacion !== 'Rentar';
  const renta = f.operacion !== 'Vender';
  // Si solo se renta, `precio` ya es la renta mensual
  const rango = f.precio != null
    ? rangoPrecio(f.precio, f.moneda ?? 'Q', venta ? '' : ' / mes')
    : '';
  const rangoRenta = venta && renta && f.precio_renta != null ? rangoPrecio(f.precio_renta, f.moneda_renta ?? f.moneda ?? 'Q', ' / mes') : '';
  return {
    id: f.id,
    tipo: f.tipo ?? 'Propiedad',
    zona: f.zona ?? '',
    dormitorios: f.dormitorios,
    m2: f.m2_construccion,
    rango,
    rangoRenta,
    foto,
  };
}

export const ESTADOS_SOLICITUD = ['nueva', 'contactado', 'descartada'] as const;
export type EstadoSolicitud = (typeof ESTADOS_SOLICITUD)[number];
export const ETIQUETA_SOLICITUD: Record<EstadoSolicitud, string> = { nueva: 'Nueva', contactado: 'Contactado', descartada: 'Descartada' };
