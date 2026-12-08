import 'server-only';
import { createHash } from 'node:crypto';
import { type Respuestas, evaluar } from '@/lib/sintonia';
import { supabaseServidor } from '@/lib/supabase/servidor';
import { obtenerTipoCambio } from '@/lib/tipo-cambio';
import { type Anuncio, DOMINIO_TEXTO_PEGADO, validarAnuncios } from '@/lib/radar/anuncios';
import { buscarAnuncios, extraerDeTexto } from '@/lib/radar/claude';
import { describirComprador } from '@/lib/radar/perfil';
import { SINTONIA_MINIMA_RADAR, maxBusquedasPorComprador, maxCompradoresPorDia } from '@/lib/radar/config';

export type Origen = 'registro' | 'manual' | 'diario';
export type Corrida =
  | { ok: true; encontrados: number; enSintonia: number; busquedas: number; descartados: number }
  | { ok: false; error: string; omitida?: boolean };

const DESFASE_GT_MS = -6 * 3600 * 1000;

/** Medianoche de hoy en Guatemala, como fecha ISO (UTC). */
export function inicioDiaGT(ahora = Date.now()): string {
  const local = new Date(ahora + DESFASE_GT_MS);
  return new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()) - DESFASE_GT_MS).toISOString();
}

export async function fuentesActivas(): Promise<{ nombre: string; dominio: string }[]> {
  const { data, error } = await supabaseServidor().from('fuentes_radar').select('nombre, dominio').eq('activo', true);
  if (error) throw new Error('No se pudieron leer las fuentes: ' + error.message);
  return data ?? [];
}

/** Guarda los anuncios sin duplicar por url y devuelve su id. No pisa el estado de seguimiento. */
async function guardarExternas(anuncios: Anuncio[], fuenteFija?: string) {
  const db = supabaseServidor();
  const urls = anuncios.map((a) => a.url);
  const { data: existentes } = await db.from('propiedades_externas').select('id, url').in('url', urls);
  const porUrl = new Map((existentes ?? []).map((e) => [e.url, e.id as string]));
  const salida: { id: string; datos: Respuestas; anuncio: Anuncio }[] = [];
  for (const a of anuncios) {
    const campos = {
      fuente: fuenteFija ?? a.fuente, titulo: a.titulo, datos: a.datos, contacto: a.contacto, resumen: a.resumen,
      precio: typeof a.datos['Precio que espera'] === 'number' ? a.datos['Precio que espera'] : null,
      moneda: typeof a.datos['Moneda'] === 'string' ? a.datos['Moneda'] : null,
      zona: typeof a.datos['Zona o municipio'] === 'string' ? a.datos['Zona o municipio'] : null,
      ultima_vista: new Date().toISOString(),
    };
    let id = porUrl.get(a.url);
    if (id) {
      await db.from('propiedades_externas').update(campos).eq('id', id);
    } else {
      const { data, error } = await db.from('propiedades_externas').insert({ url: a.url, ...campos }).select('id').single();
      if (error || !data) { console.error('guardarExternas', error); continue; }
      id = data.id as string;
      porUrl.set(a.url, id);
    }
    salida.push({ id, datos: a.datos as Respuestas, anuncio: a });
  }
  return salida;
}

/** Evalúa cada anuncio contra cada comprador con el mismo motor y guarda los de 60 puntos o más. */
async function cruzar(compradores: { id: string; respuestas: Respuestas }[], externas: { id: string; datos: Respuestas }[]): Promise<number> {
  const tc = (await obtenerTipoCambio()).valor;
  const filas: { comprador_id: string; externa_id: string; score: number; tipo: string; explicacion: string }[] = [];
  for (const c of compradores) {
    for (const e of externas) {
      const r = evaluar(c.respuestas, e.datos, tc);
      if (!r || r.score < SINTONIA_MINIMA_RADAR) continue;
      filas.push({ comprador_id: c.id, externa_id: e.id, score: r.score, tipo: r.tipo === 'Match' ? 'Sintonía' : 'Casi', explicacion: r.explicacion });
    }
  }
  if (filas.length) {
    const { error } = await supabaseServidor().from('sintonias_externas').upsert(filas, { onConflict: 'comprador_id,externa_id' });
    if (error) throw new Error('No se pudieron guardar las sintonías: ' + error.message);
  }
  return filas.length;
}

/** ¿Se puede buscar hoy para este comprador? Aplica "una vez al día" y el tope de compradores por día. */
export async function puedeBuscar(compradorId: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const db = supabaseServidor();
  const hoy = inicioDiaGT();
  const hace15min = new Date(Date.now() - 15 * 60_000).toISOString();
  const { data: previas } = await db.from('busquedas_radar').select('comprador_id, estado, creado').gte('creado', hoy).not('comprador_id', 'is', null);
  const filas = previas ?? [];
  const yaHecha = filas.some((f) => f.comprador_id === compradorId && (f.estado === 'lista' || (f.estado === 'en curso' && f.creado >= hace15min)));
  if (yaHecha) return { ok: false, error: 'Ya se buscó hoy para este comprador. El Radar repite la búsqueda una vez al día para cuidar el costo.' };
  const distintos = new Set(filas.filter((f) => f.estado !== 'error').map((f) => f.comprador_id));
  if (distintos.size >= maxCompradoresPorDia()) return { ok: false, error: `Se alcanzó el límite de ${maxCompradoresPorDia()} compradores por día.` };
  return { ok: true };
}

/** Búsqueda completa para un comprador. Nunca lanza: devuelve el resultado o el error. */
export async function buscarParaComprador(compradorId: string, origen: Origen): Promise<Corrida> {
  const db = supabaseServidor();
  const { data: comp } = await db.from('compradores').select('id, estado, respuestas').eq('id', compradorId).maybeSingle();
  if (!comp) return { ok: false, error: 'No encontramos al comprador.' };
  if (!['Activo', 'En negociación'].includes(comp.estado)) return { ok: false, error: 'El comprador no está activo.', omitida: true };
  const permiso = await puedeBuscar(compradorId);
  if (!permiso.ok) return { ok: false, error: permiso.error, omitida: true };

  const { data: corrida } = await db.from('busquedas_radar').insert({ comprador_id: compradorId, origen, estado: 'en curso' }).select('id').single();
  const idCorrida = corrida?.id as number | undefined;
  const cerrar = async (campos: Record<string, unknown>) => { if (idCorrida) await db.from('busquedas_radar').update(campos).eq('id', idCorrida); };

  try {
    const fuentes = await fuentesActivas();
    const dominios = fuentes.map((f) => f.dominio);
    const respuestas = comp.respuestas as Respuestas;
    const r = await buscarAnuncios(describirComprador(respuestas), dominios, maxBusquedasPorComprador());
    const { validos, descartados } = validarAnuncios(r.crudo, dominios);
    if (r.crudo == null) throw new Error('Claude no devolvió una lista de anuncios legible.' + (r.detenido === 'refusal' ? ' (rechazó la consulta)' : ''));

    const guardadas = await guardarExternas(validos);
    // Se cruza con este comprador (los demás compradores se cruzan cuando se agrega a mano o en su propia búsqueda)
    const enSintonia = await cruzar([{ id: compradorId, respuestas }], guardadas);
    await cerrar({ estado: 'lista', busquedas: r.consumo.busquedas, encontrados: guardadas.length, en_sintonia: enSintonia });
    console.log(`[radar] ${origen} ${compradorId}: ${r.consumo.busquedas} búsquedas, ${r.consumo.tokensEntrada} tokens de entrada, ${r.consumo.tokensSalida} de salida, ${guardadas.length} anuncios, ${enSintonia} en sintonía`);
    return { ok: true, encontrados: guardadas.length, enSintonia, busquedas: r.consumo.busquedas, descartados };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error('[radar] error', msg);
    await cerrar({ estado: 'error', error: msg.slice(0, 500) });
    return { ok: false, error: 'La búsqueda falló: ' + msg.slice(0, 200) };
  }
}

/** Anuncio pegado a mano: se extrae con Claude y se cruza contra todos los compradores activos. */
export async function agregarAnuncioManual(entrada: { url?: string; texto?: string }): Promise<
  { ok: true; titulo: string; compradoresEnSintonia: number } | { ok: false; error: string }> {
  const db = supabaseServidor();
  const hash = createHash('sha256').update(entrada.texto ?? entrada.url ?? '').digest('hex').slice(0, 16);
  const { data: corrida } = await db.from('busquedas_radar').insert({ comprador_id: null, origen: 'manual', estado: 'en curso' }).select('id').single();
  const cerrar = async (campos: Record<string, unknown>) => { if (corrida) await db.from('busquedas_radar').update(campos).eq('id', corrida.id); };
  try {
    const r = await extraerDeTexto(entrada);
    const primero = Array.isArray(r.crudo) ? r.crudo[0] : null;
    if (!primero || typeof primero !== 'object') throw new Error('No pudimos reconocer una propiedad en ese contenido. Pegue el texto completo del anuncio.');
    const urlFinal = entrada.url?.trim() || `https://${DOMINIO_TEXTO_PEGADO}/${hash}`;
    const { validos } = validarAnuncios([{ ...(primero as object), url: urlFinal }]);
    if (!validos.length) throw new Error('El anuncio no trae datos suficientes (tipo, zona, precio…).');
    const guardadas = await guardarExternas(validos, 'Agregada a mano');
    const { data: compradores } = await db.from('compradores').select('id, respuestas').in('estado', ['Activo', 'En negociación']);
    const enSintonia = await cruzar((compradores ?? []).map((c) => ({ id: c.id, respuestas: c.respuestas as Respuestas })), guardadas);
    await cerrar({ estado: 'lista', busquedas: r.consumo.busquedas, encontrados: guardadas.length, en_sintonia: enSintonia });
    return { ok: true, titulo: validos[0].titulo, compradoresEnSintonia: enSintonia };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    await cerrar({ estado: 'error', error: msg.slice(0, 500) });
    return { ok: false, error: msg.slice(0, 250) };
  }
}

/** Corrida diaria: compradores activos que hoy todavía no se han buscado, hasta el tope y el tiempo disponibles. */
export async function corridaDiaria(tiempoMaxMs: number): Promise<{ intentados: number; buscados: number; errores: number; pendientes: number }> {
  const db = supabaseServidor();
  const inicio = Date.now();
  const { data: activos } = await db.from('compradores').select('id').in('estado', ['Activo', 'En negociación']).order('creado', { ascending: true });
  const { data: hechos } = await db.from('busquedas_radar').select('comprador_id').gte('creado', inicioDiaGT()).in('estado', ['lista', 'en curso']);
  const yaHechos = new Set((hechos ?? []).map((h) => h.comprador_id));
  const cola = (activos ?? []).map((a) => a.id as string).filter((id) => !yaHechos.has(id));
  let buscados = 0, errores = 0, intentados = 0;
  for (const id of cola) {
    if (Date.now() - inicio > tiempoMaxMs) break;
    intentados++;
    const r = await buscarParaComprador(id, 'diario');
    if (r.ok) buscados++;
    else if (!r.omitida) errores++;
    else if (/límite/.test(r.error)) break; // tope diario alcanzado
  }
  return { intentados, buscados, errores, pendientes: Math.max(0, cola.length - intentados) };
}
