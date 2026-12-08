import 'server-only';
import { supabaseServidor } from '@/lib/supabase/servidor';
import { obtenerTipoCambio } from '@/lib/tipo-cambio';
import { correr } from '@/lib/radar/claude';
import { TIPO_HERRAMIENTA_BUSQUEDA } from '@/lib/radar/config';
import { fuentesActivas } from '@/lib/radar/correr';
import { type Comparable, RESPUESTA_ESTUDIO, calcularEstadisticas, extraerObjeto } from '@/lib/inversion/estadisticas';

/** Estudio de mercado de rentas hecho con la AI. Un estudio por propiedad cada 7 días como máximo. */
export const DIAS_ENTRE_ESTUDIOS = 7;
const MAX_BUSQUEDAS_ESTUDIO = 3;
const MINUTOS_ATASCADO = 10;
const HORAS_REINTENTO_ERROR = 1;

export type Estudio = {
  propiedadId: string;
  creado: string;
  estado: 'en curso' | 'listo' | 'error';
  comparables: Comparable[];
  minM2Usd: number | null;
  maxM2Usd: number | null;
  medianaM2Usd: number | null;
  frases: string[];
  busquedas: number;
  error: string | null;
};

type Fila = {
  propiedad_id: string; creado: string; estado: Estudio['estado']; comparables: Comparable[] | null;
  min_m2: number | null; max_m2: number | null; mediana_m2: number | null; resumen: string | null; busquedas: number; error: string | null;
};

const aEstudio = (f: Fila): Estudio => ({
  propiedadId: f.propiedad_id, creado: f.creado, estado: f.estado, comparables: f.comparables ?? [],
  minM2Usd: f.min_m2 == null ? null : Number(f.min_m2), maxM2Usd: f.max_m2 == null ? null : Number(f.max_m2),
  medianaM2Usd: f.mediana_m2 == null ? null : Number(f.mediana_m2),
  frases: (f.resumen ?? '').split('\n').map((s) => s.trim()).filter(Boolean), busquedas: f.busquedas, error: f.error,
});

export async function obtenerEstudio(id: string): Promise<Estudio | null> {
  const { data } = await supabaseServidor().from('estudios_renta').select('*').eq('propiedad_id', id).maybeSingle();
  return data ? aEstudio(data as Fila) : null;
}

const edadMs = (iso: string) => Date.now() - new Date(iso).getTime();

/**
 * Reserva el turno de un estudio (solo uno a la vez por propiedad) y devuelve true si este
 * llamado debe correrlo. Respeta los 7 días, aunque mucha gente abra la página.
 */
export async function reservarEstudio(id: string, forzar = false): Promise<boolean> {
  const db = supabaseServidor();
  const { data: prop } = await db.from('propiedades').select('operacion, m2_construccion').eq('id', id).maybeSingle();
  if (!prop || prop.operacion === 'Rentar' || !prop.m2_construccion) return false;

  const actual = await obtenerEstudio(id);
  const ahora = new Date().toISOString();
  if (actual) {
    if (actual.estado === 'en curso' && edadMs(actual.creado) < MINUTOS_ATASCADO * 60000) return false;
    if (!forzar) {
      if (actual.estado === 'listo' && edadMs(actual.creado) < DIAS_ENTRE_ESTUDIOS * 86400000) return false;
      if (actual.estado === 'error' && edadMs(actual.creado) < HORAS_REINTENTO_ERROR * 3600000) return false;
    }
    // Solo gana quien logre cambiar la fila que leyó (evita estudios duplicados)
    const { data } = await db.from('estudios_renta').update({ estado: 'en curso', creado: ahora, error: null })
      .eq('propiedad_id', id).eq('creado', actual.creado).select('propiedad_id');
    return !!data?.length;
  }
  const { error } = await db.from('estudios_renta').insert({ propiedad_id: id, estado: 'en curso', creado: ahora });
  return !error; // si otro lo insertó primero, falla por llave repetida
}

async function guardarError(id: string, mensaje: string) {
  await supabaseServidor().from('estudios_renta').update({ estado: 'error', error: mensaje.slice(0, 500) }).eq('propiedad_id', id);
}

/** Hace el estudio (llama a Claude con búsqueda web) y lo guarda. Úselo solo después de reservarEstudio. */
export async function estudiar(id: string): Promise<void> {
  const db = supabaseServidor();
  try {
    const { data: p } = await db.from('propiedades').select('tipo, zona, condominio, moneda, dormitorios, m2_construccion').eq('id', id).maybeSingle();
    if (!p) throw new Error('No se encontró la propiedad.');
    const fuentes = await fuentesActivas();
    if (!fuentes.length) throw new Error('No hay fuentes activas. Active al menos una en Radar → Fuentes.');
    const dominios = fuentes.map((f) => f.dominio);
    const tc = (await obtenerTipoCambio()).valor;
    const m2 = Number(p.m2_construccion);

    const system = `Eres analista de mercado inmobiliario de CONSULT-US en Guatemala. Buscas en portales públicos anuncios de RENTA vigentes de propiedades parecidas a una propiedad dada, para estimar cuánto se paga de renta por m². Solo búsqueda web en páginas públicas.

Reglas estrictas:
- Solo anuncios de RENTA (no venta), vigentes, de una propiedad individual (no listas de resultados).
- Parecidos: mismo tipo, misma zona o zonas vecinas, y tamaño parecido (entre ${Math.round(m2 * 0.6)} y ${Math.round(m2 * 1.5)} m² de construcción).
- Para cada anuncio: "url" exacto, "fuente" (nombre del portal), "titulo" (tuyo, corto), "renta_mensual" (solo el número publicado), "moneda" ("US$" o "Q") y "m2" (metros cuadrados de CONSTRUCCIÓN que publica el anuncio). Si el anuncio no publica los m², o la renta, NO lo incluyas. Nunca inventes ni estimes datos.
- "mercado": 2 o 3 frases cortas en español sencillo sobre cómo está la renta en esa zona, basadas solo en lo que encontraste (si encontraste poco, dilo).

Tu respuesta final debe ser ÚNICAMENTE un objeto JSON, sin texto antes ni después:
{"anuncios":[{"url":"...","fuente":"...","titulo":"...","renta_mensual":2500,"moneda":"US$","m2":180}],"mercado":["frase 1","frase 2"]}
Si no encuentras nada, responde {"anuncios":[],"mercado":["No encontramos anuncios de renta comparables en esta zona."]}.`;
    const mensaje = `Busca anuncios de renta parecidos a esta propiedad:\n- Tipo: ${p.tipo}\n- Zona: ${p.zona}${p.condominio ? ` (condominio o residencial: ${p.condominio})` : ''}\n- Construcción: ${m2} m²${p.dormitorios ? `\n- Dormitorios: ${p.dormitorios}` : ''}\nIntenta conseguir entre 5 y 10 anuncios.`;

    const r = await correr({
      system, mensaje, maxTokens: 8000,
      herramientas: [{
        type: TIPO_HERRAMIENTA_BUSQUEDA, name: 'web_search', max_uses: MAX_BUSQUEDAS_ESTUDIO, allowed_domains: dominios,
        user_location: { type: 'approximate', city: 'Guatemala City', region: 'Guatemala', timezone: 'America/Guatemala' },
      }],
    });
    const crudo = RESPUESTA_ESTUDIO.safeParse(extraerObjeto(r.texto));
    if (!crudo.success) throw new Error('La respuesta de la AI no tuvo el formato esperado.');
    const est = calcularEstadisticas(crudo.data.anuncios, dominios, tc);
    const frases = crudo.data.mercado.map((s) => s.trim()).filter(Boolean).slice(0, 3).map((s) => s.slice(0, 400));

    await db.from('estudios_renta').update({
      estado: 'listo', creado: new Date().toISOString(), comparables: est.comparables,
      min_m2: est.minM2, max_m2: est.maxM2, mediana_m2: est.medianaM2,
      resumen: frases.join('\n'), busquedas: r.consumo.busquedas, error: null,
    }).eq('propiedad_id', id);
  } catch (e) {
    console.error('estudio de renta', id, e);
    await guardarError(id, e instanceof Error ? e.message : 'Error desconocido');
  }
}

/** Atajo: reserva y, si le tocó, hace el estudio. Pensado para usarse dentro de after(). */
export async function iniciarEstudio(id: string, forzar = false): Promise<void> {
  try { if (await reservarEstudio(id, forzar)) await estudiar(id); }
  catch (e) { console.error('iniciarEstudio', id, e); }
}
