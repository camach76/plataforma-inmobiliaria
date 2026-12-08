import 'server-only';
import { supabaseServidor, urlFoto } from '@/lib/supabase/servidor';

/**
 * Campos que SÍ pueden verse en público. Nunca se incluyen: precio mínimo,
 * dirección exacta, nombre/teléfono/correo del propietario ni las respuestas completas.
 */
export type PropiedadPublica = {
  id: string;
  fecha: string;
  esEjemplo: boolean;
  operacion: string;
  tipo: string;
  zona: string;
  condominio: string;
  moneda: string; // 'Q' o 'US$'
  precio: number | null;
  precioQ: number | null;
  dormitorios: number | null;
  banos: number | null;
  mediosBanos: number | null;
  parqueos: number | null;
  m2c: number | null;
  m2t: number | null;
  niveles: number | null;
  anio: number | null;
  estadoProp: string;
  ambientes: string[];
  amenidades: string[];
  seguridad: string;
  amueblada: string;
  cuota: number | null;
  mascotas: string;
  descripcion: string;
  fotos: string[]; // URLs públicas
};

export const COLUMNAS =
  'id, creado, operacion, tipo, zona, condominio, moneda, precio, precio_q, dormitorios, banos, parqueos, m2_construccion, m2_terreno, respuestas';

export type Fila = {
  id: string;
  creado: string;
  operacion: string | null;
  tipo: string | null;
  zona: string | null;
  condominio: string | null;
  moneda: string | null;
  precio: number | null;
  precio_q: number | null;
  dormitorios: number | null;
  banos: number | null;
  parqueos: number | null;
  m2_construccion: number | null;
  m2_terreno: number | null;
  respuestas: Record<string, unknown>;
};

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

export function aPublica(f: Fila, fotos: string[]): PropiedadPublica {
  const r = f.respuestas ?? {};
  return {
    id: f.id,
    fecha: f.creado,
    esEjemplo: f.id.startsWith('EJ'),
    operacion: txt(f.operacion),
    tipo: txt(f.tipo),
    zona: txt(f.zona),
    condominio: txt(f.condominio),
    moneda: /US/.test(txt(f.moneda)) ? 'US$' : 'Q',
    precio: f.precio,
    precioQ: f.precio_q,
    dormitorios: f.dormitorios,
    banos: f.banos,
    mediosBanos: num(r['Medios baños']),
    parqueos: f.parqueos,
    m2c: f.m2_construccion,
    m2t: f.m2_terreno,
    niveles: num(r['Niveles']),
    anio: num(r['Año de construcción o de la última remodelación']),
    estadoProp: txt(r['Estado de la propiedad']),
    ambientes: lista(r['¿Qué ambientes tiene?']),
    amenidades: lista(r['Amenidades del condominio']),
    seguridad: txt(r['Seguridad']),
    amueblada: txt(r['¿Se entrega amueblada?']),
    cuota: num(r['Cuota de mantenimiento mensual']),
    mascotas: txt(r['Si es renta: ¿se permiten mascotas?']),
    descripcion: txt(r['¿Qué es lo que más le gusta de vivir ahí?']),
    fotos,
  };
}

export async function fotosDe(ids: string[]): Promise<Map<string, string[]>> {
  const mapa = new Map<string, string[]>();
  if (!ids.length) return mapa;
  const { data, error } = await supabaseServidor()
    .from('fotos')
    .select('propiedad_id, ruta, orden')
    .in('propiedad_id', ids)
    .order('orden', { ascending: true });
  if (error) throw new Error('No se pudieron leer las fotos: ' + error.message);
  for (const f of data ?? []) {
    const arr = mapa.get(f.propiedad_id) ?? [];
    arr.push(urlFoto(f.ruta));
    mapa.set(f.propiedad_id, arr);
  }
  return mapa;
}

/** Catálogo: solo Publicadas y no privadas. */
export async function listarPublicas(): Promise<PropiedadPublica[]> {
  const { data, error } = await supabaseServidor()
    .from('propiedades')
    .select(COLUMNAS)
    .eq('estado', 'Publicada')
    .eq('privado', false)
    .order('creado', { ascending: false });
  if (error) throw new Error('No se pudieron leer las propiedades: ' + error.message);
  const filas = (data ?? []) as Fila[];
  const fotos = await fotosDe(filas.map((f) => f.id));
  return filas.map((f) => aPublica(f, fotos.get(f.id) ?? []));
}

export async function obtenerPublica(id: string): Promise<PropiedadPublica | null> {
  if (!/^[A-Za-z0-9]{3,20}$/.test(id)) return null;
  const { data, error } = await supabaseServidor()
    .from('propiedades')
    .select(COLUMNAS)
    .eq('id', id)
    .eq('estado', 'Publicada')
    .eq('privado', false)
    .maybeSingle();
  if (error) throw new Error('No se pudo leer la propiedad: ' + error.message);
  if (!data) return null;
  const fotos = await fotosDe([id]);
  return aPublica(data as Fila, fotos.get(id) ?? []);
}

export { tituloDe, precioTexto } from '@/lib/propiedades-texto';
