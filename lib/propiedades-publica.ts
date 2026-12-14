// Lo que SÍ puede verse en público de una propiedad. Código puro (sin servidor) para poder probarlo.
//
// Nunca se incluyen: precio mínimo, dirección exacta, nombre del condominio o edificio,
// datos del propietario ni las respuestas completas.

export type PropiedadPublica = {
  id: string;
  fecha: string;
  esEjemplo: boolean;
  operacion: string;
  tipo: string;
  zona: string;
  moneda: string; // 'Q' o 'US$' (moneda de `precio`)
  precio: number | null; // venta si hay venta; si solo se renta, la renta mensual
  precioQ: number | null;
  precioRenta: number | null; // renta mensual cuando la propiedad se vende y se renta
  monedaRenta: string;
  dormitorios: number | null;
  banos: number | null;
  mediosBanos: number | null;
  parqueos: number | null;
  m2c: number | null;
  m2t: number | null;
  niveles: number | null;
  anio: number | null; // año de construcción
  remodelacion: number | null; // año de la última remodelación
  queSeRemodelo: string;
  planos: string; // 'Sí' | 'No' | ''
  cesionDerechos: string;
  estadoProp: string;
  ambientes: string[];
  amenidades: string[];
  seguridad: string;
  amueblada: string; // venta
  rentaAmueblada: string; // renta: Amueblada / Semi amueblada / Sin amueblar
  rentaIncluyeMantenimiento: string;
  cuota: number | null;
  monedaCuota: string;
  luz: number | null;
  monedaLuz: string;
  agua: number | null;
  monedaAgua: string;
  aguaIncluida: boolean;
  mascotas: string;
  descripcion: string;
  fotos: string[]; // URLs públicas
};

/** Columnas que se leen para lo público. A propósito NO está `condominio`. */
export const COLUMNAS =
  'id, creado, operacion, tipo, zona, moneda, precio, precio_q, precio_renta, moneda_renta, dormitorios, banos, parqueos, m2_construccion, m2_terreno, respuestas';

export type Fila = {
  id: string;
  creado: string;
  operacion: string | null;
  tipo: string | null;
  zona: string | null;
  condominio?: string | null; // nunca se copia a lo público
  moneda: string | null;
  precio: number | null;
  precio_q: number | null;
  precio_renta?: number | null;
  moneda_renta?: string | null;
  dormitorios: number | null;
  banos: number | null;
  parqueos: number | null;
  m2_construccion: number | null;
  m2_terreno: number | null;
  respuestas: Record<string, unknown>;
};

/** Una propiedad solo sale en el catálogo si está Publicada, no es privada y no es exclusiva. */
export function esPublicable(f: { estado: string; privado: boolean; visibilidad?: string | null }): boolean {
  return f.estado === 'Publicada' && !f.privado && f.visibilidad !== 'exclusiva';
}

const num = (x: unknown): number | null => {
  if (typeof x === 'number') return x;
  const s = String(x ?? '').replace(/[^0-9.]/g, '');
  return s === '' ? null : Number(s);
};
const txt = (x: unknown): string => (x == null ? '' : String(x));
const lista = (x: unknown): string[] => {
  const s = txt(x).trim();
  return s ? s.split(/\s*,\s*/) : [];
};
export const simboloMoneda = (x: unknown): 'Q' | 'US$' => (/US/.test(txt(x)) ? 'US$' : 'Q');

export function aPublica(f: Fila, fotos: string[]): PropiedadPublica {
  const r = f.respuestas ?? {};
  const operacion = txt(f.operacion);
  const moneda = simboloMoneda(f.moneda);
  const respaldo = (llave: string) => (r[llave] ? simboloMoneda(r[llave]) : moneda);
  return {
    id: f.id,
    fecha: f.creado,
    esEjemplo: f.id.startsWith('EJ'),
    operacion,
    tipo: txt(f.tipo),
    zona: txt(f.zona),
    moneda,
    precio: f.precio,
    precioQ: f.precio_q,
    precioRenta: operacion === 'Cualquiera de las dos' ? (f.precio_renta ?? null) : null,
    monedaRenta: f.moneda_renta ? simboloMoneda(f.moneda_renta) : moneda,
    dormitorios: f.dormitorios,
    banos: f.banos,
    mediosBanos: num(r['Medios baños']),
    parqueos: f.parqueos,
    m2c: f.m2_construccion,
    m2t: f.m2_terreno,
    niveles: num(r['Niveles']),
    // Las respuestas anteriores a la Fase 1 traían un solo año ("construcción o última remodelación")
    anio: num(r['Año de construcción']) ?? num(r['Año de construcción o de la última remodelación']),
    remodelacion: num(r['Última remodelación']),
    queSeRemodelo: txt(r['¿Qué se remodeló?']),
    planos: txt(r['¿Posee planos?']),
    cesionDerechos: txt(r['Estado de la propiedad']) === 'En planos o preventa' ? txt(r['¿Es cesión de derechos?']) : '',
    estadoProp: txt(r['Estado de la propiedad']),
    ambientes: lista(r['¿Qué ambientes tiene?']),
    amenidades: lista(r['Amenidades del condominio']),
    seguridad: txt(r['Seguridad']),
    amueblada: txt(r['¿Se entrega amueblada?']),
    rentaAmueblada: txt(r['¿Se renta amueblada?']),
    rentaIncluyeMantenimiento: txt(r['¿La renta incluye mantenimiento?']),
    cuota: num(r['Cuota de mantenimiento mensual']),
    monedaCuota: respaldo('Cuota de mantenimiento mensual [moneda]'),
    luz: num(r['Promedio mensual de luz']),
    monedaLuz: respaldo('Promedio mensual de luz [moneda]'),
    agua: num(r['Promedio mensual de agua']),
    monedaAgua: respaldo('Promedio mensual de agua [moneda]'),
    aguaIncluida: txt(r['El agua está incluida en el mantenimiento']) === 'Sí',
    mascotas: txt(r['Si es renta: ¿se permiten mascotas?']),
    descripcion: txt(r['¿Qué es lo que más le gusta de vivir ahí?']),
    fotos,
  };
}

export type MontosPublicos = {
  venta: { moneda: string; valor: number } | null;
  renta: { moneda: string; valor: number } | null;
};

/** Qué montos se muestran según la operación: venta, renta o los dos. */
export function montosPublicos(p: Pick<PropiedadPublica, 'operacion' | 'precio' | 'moneda' | 'precioRenta' | 'monedaRenta'>): MontosPublicos {
  const venta = p.operacion !== 'Rentar' && p.precio != null ? { moneda: p.moneda, valor: p.precio } : null;
  let renta: MontosPublicos['renta'] = null;
  if (p.operacion === 'Rentar' && p.precio != null) renta = { moneda: p.moneda, valor: p.precio };
  else if (p.operacion === 'Cualquiera de las dos' && p.precioRenta != null) renta = { moneda: p.monedaRenta, valor: p.precioRenta };
  return { venta, renta };
}
