import 'server-only';
import { type EntradaInversion, recomendarRenta } from '@/lib/inversion';
import { mercadoEnMoneda } from '@/lib/negocio';
import { obtenerEstudio } from '@/lib/inversion/mercado';
import { comparablesPropios, comparablesWeb } from '@/lib/estudio/comparables';
import {
  calcularResultados, estadoTrasCalcular, limpiarComparables, modoDe, operacionIncluyeRenta, operacionIncluyeVenta,
} from '@/lib/estudio/calculo';
import { correoConfigurado, enviarEstudioPorCorreo } from '@/lib/estudio/correo';
import { generarPdf } from '@/lib/estudio/pdf';
import type { Comparable, MonedaEstudio, Resultados, Sujeto } from '@/lib/estudio/tipos';
import { supabaseServidor } from '@/lib/supabase/servidor';
import { obtenerTipoCambio } from '@/lib/tipo-cambio';

export const BUCKET_ESTUDIOS = 'estudios';
const MINUTOS_ATASCADO = 10;

export type EntradaGuardada = { sujeto: Sujeto | null; moneda?: MonedaEstudio };

export type FilaEstudio = {
  id: string; propiedad_id: string | null; creado_por: string; estado: string; comparables: Comparable[] | null; resultados: Resultados | null;
  entrada: EntradaGuardada | null; pdf_path: string | null; enviado_a: string | null; fecha_envio: string | null;
  error: string | null; creado: string; actualizado: string;
};

const num = (x: unknown): number | null => (x == null || x === '' || !Number.isFinite(Number(x)) ? null : Number(x));
const aMoneda = (x: unknown): MonedaEstudio => (/US|\$|d[oó]lar/i.test(String(x ?? '')) ? 'US$' : 'Q');

/** Lo que se estudia de una propiedad registrada. NUNCA se lee la dirección exacta ni el nombre del edificio. */
export async function sujetoDePropiedad(id: string): Promise<{ sujeto: Sujeto; exclusiva: boolean; correo: string; nombre: string } | null> {
  const { data: p } = await supabaseServidor()
    .from('propiedades')
    .select('id, tipo, zona, operacion, moneda, precio, precio_renta, moneda_renta, dormitorios, banos, parqueos, m2_construccion, m2_terreno, visibilidad, propietario_nombre, propietario_correo')
    .eq('id', id).maybeSingle();
  if (!p) return null;
  const op: Sujeto['operacion'] = p.operacion === 'Rentar' ? 'Rentar' : p.operacion === 'Vender' ? 'Vender' : 'Vender y rentar';
  const rentaSola = op === 'Rentar';
  return {
    sujeto: {
      tipo: p.tipo ?? 'Propiedad', zona: p.zona ?? '', operacion: op, m2c: num(p.m2_construccion), m2t: num(p.m2_terreno),
      dormitorios: num(p.dormitorios), banos: num(p.banos), parqueos: num(p.parqueos),
      precio: num(rentaSola ? (p.precio_renta ?? p.precio) : p.precio), moneda: aMoneda(rentaSola ? (p.moneda_renta ?? p.moneda) : p.moneda),
    },
    exclusiva: p.visibilidad === 'exclusiva',
    correo: String(p.propietario_correo ?? ''),
    nombre: String(p.propietario_nombre ?? '').split(' ')[0],
  };
}

export const tituloDeSujeto = (s: Sujeto) => `${s.tipo}${s.zona ? ` en ${s.zona}` : ''}`;

/** Crea el estudio en 'pendiente' (no corre nada todavía). */
export async function crearEstudioPendiente(
  propiedadId: string | null, creadoPor: string, extra?: { sujeto?: Sujeto; comparables?: Comparable[]; moneda?: MonedaEstudio },
): Promise<string | null> {
  const { data, error } = await supabaseServidor().from('estudios_mercado')
    .insert({
      propiedad_id: propiedadId, creado_por: creadoPor, estado: 'pendiente', comparables: extra?.comparables ?? [],
      entrada: extra ? { sujeto: extra.sujeto ?? null, moneda: extra.moneda ?? extra.sujeto?.moneda } : null,
    })
    .select('id').single();
  if (error || !data) { console.error('crearEstudioPendiente', error); return null; }
  return data.id as string;
}

async function leerFila(id: string): Promise<FilaEstudio | null> {
  const { data } = await supabaseServidor().from('estudios_mercado').select('*').eq('id', id).maybeSingle();
  return (data as FilaEstudio | null) ?? null;
}

/** Solo un proceso a la vez por estudio: gana quien logre pasarlo a 'generando'. */
async function reservar(f: FilaEstudio): Promise<boolean> {
  if (f.estado === 'generando' && Date.now() - new Date(f.actualizado).getTime() < MINUTOS_ATASCADO * 60000) return false;
  const { data } = await supabaseServidor().from('estudios_mercado')
    .update({ estado: 'generando', error: null, actualizado: new Date().toISOString() })
    .eq('id', f.id).eq('actualizado', f.actualizado).select('id');
  return !!data?.length;
}

/** Renta recomendada por m² con lib/inversion.ts (supuestos del cotizador: 20 % de enganche, 20 años, 8 % anual, 1 mes vacío al año). */
async function rentaRecomendada(s: Sujeto, propiedadId: string | null, tc: number): Promise<{ rentaRecomendadaM2: number | null; veredicto: string } | null> {
  if (!(operacionIncluyeVenta(s.operacion) && operacionIncluyeRenta(s.operacion)) || !s.precio || !s.m2c) return null;
  try {
    const entrada: EntradaInversion = {
      precio: s.precio, metros: s.m2c, enganche: s.precio * 0.2, tasaAnual: 8, anios: 20, mantenimiento: 0, otrosGastos: 0,
      vacanciaPct: (1 / 12) * 100, administracionPct: 0, gastosCompraPct: 0, plusvaliaPct: 0, rentaM2: 0,
    };
    const est = propiedadId ? await obtenerEstudio(propiedadId) : null; // estudio de renta de la zona, si ya existe
    const mercado = est ? mercadoEnMoneda({
      estado: est.estado, comparables: est.comparables.length, minM2Usd: est.minM2Usd, maxM2Usd: est.maxM2Usd, medianaM2Usd: est.medianaM2Usd,
    }, s.moneda, tc) : null;
    const rec = recomendarRenta(entrada, mercado);
    return { rentaRecomendadaM2: rec.rentaRecomendadaM2, veredicto: rec.veredicto === 'sin datos de mercado' ? 'Según los números del negocio (sin datos de renta de la zona)' : `Renta ${rec.veredicto}` };
  } catch { return null; }
}

/**
 * Hace (o rehace) un estudio.
 * - `buscar: true`: junta comparables propios y de portales (usa búsquedas web).
 * - `buscar: false`: recalcula con los comparables guardados (respetando los que el equipo quitó). No gasta búsquedas.
 */
export async function ejecutarEstudio(id: string, opciones: { buscar: boolean } = { buscar: true }): Promise<{ ok: boolean; error?: string }> {
  const db = supabaseServidor();
  const f = await leerFila(id);
  if (!f) return { ok: false, error: 'No existe ese estudio.' };
  if (!(await reservar(f))) return { ok: false, error: 'Ese estudio ya se está generando.' };
  try {
    const ahora = Date.now();
    const tc = (await obtenerTipoCambio()).valor;
    let sujeto = f.entrada?.sujeto ?? null;
    let exclusiva = false;
    let correo = '';
    let nombre = '';
    if (f.propiedad_id) {
      const p = await sujetoDePropiedad(f.propiedad_id);
      if (!p) throw new Error('La propiedad ya no existe.');
      sujeto = p.sujeto; exclusiva = p.exclusiva; correo = p.correo; nombre = p.nombre;
    }
    // Estudio hecho a partir de propiedades escogidas (sin una propiedad que estudiar): solo se comparan entre sí
    const soloComparables = !sujeto;
    if (soloComparables && !(f.comparables?.length)) throw new Error('El estudio no tiene datos de la propiedad.');
    const moneda: MonedaEstudio = f.entrada?.moneda ?? f.resultados?.moneda ?? 'US$';
    const base: Sujeto = sujeto ?? { tipo: 'Propiedades', zona: '', operacion: 'Vender', m2c: null, m2t: null, dormitorios: null, banos: null, parqueos: null, precio: null, moneda };
    const modo = modoDe(base.operacion);

    let comparables: Comparable[];
    let busquedas = f.resultados?.busquedas ?? 0;
    if (opciones.buscar && !soloComparables) {
      const propios = await comparablesPropios(base, tc, ahora, f.propiedad_id);
      let web: Comparable[] = [];
      let errorWeb = '';
      try { const w = await comparablesWeb(base, tc, ahora); web = w.lista; busquedas = w.busquedas; }
      catch (e) { errorWeb = e instanceof Error ? e.message : 'Falló la búsqueda en portales.'; console.error('comparablesWeb', e); }
      comparables = limpiarComparables([...propios, ...web], modo, base.moneda, tc);
      if (errorWeb && !comparables.length) throw new Error(errorWeb); // sin nada que mostrar: error para reintentar
    } else {
      comparables = f.comparables ?? [];
    }

    const renta = await rentaRecomendada(base, f.propiedad_id, tc);
    const resultados = calcularResultados({ sujeto: base, comparables, modo, tipoCambio: tc, busquedas, renta });
    const visibles = comparables.filter((c) => !c.excluido);
    const titulo = soloComparables ? 'Comparación de propiedades' : tituloDeSujeto(base);
    const pdf = await generarPdf({ sujeto: soloComparables ? null : base, titulo, comparables: visibles, resultados, fecha: new Date() });

    const ruta = `${id}/estudio.pdf`;
    const { error: eSub } = await db.storage.from(BUCKET_ESTUDIOS).upload(ruta, pdf, { contentType: 'application/pdf', upsert: true });
    if (eSub) throw new Error('No se pudo guardar el PDF: ' + eSub.message);

    const estado = estadoTrasCalcular(resultados, exclusiva);
    await db.from('estudios_mercado').update({
      estado, comparables, resultados, entrada: { sujeto: soloComparables ? null : base, moneda: base.moneda }, pdf_path: ruta,
      error: resultados.nota || null, actualizado: new Date().toISOString(),
    }).eq('id', id);

    // Abierta y lista: se envía sola al propietario (si hay correo configurado). Exclusiva o pocos datos: queda en revisión.
    if (estado === 'listo' && f.creado_por === 'auto' && correo) {
      if (correoConfigurado()) {
        const r = await enviarEstudioPorCorreo({ para: correo, nombre, titulo, pdf, nombreArchivo: 'Estudio-de-mercado-INMOBO.pdf' });
        if (r.ok) await db.from('estudios_mercado').update({ estado: 'enviado', enviado_a: correo, fecha_envio: new Date().toISOString(), error: null }).eq('id', id);
        else await db.from('estudios_mercado').update({ error: `No se pudo enviar el correo: ${r.error}`.slice(0, 500) }).eq('id', id);
      } // sin llave de Resend: queda 'listo' y visible en /mi-cuenta
    }
    return { ok: true };
  } catch (e) {
    console.error('ejecutarEstudio', id, e);
    const msg = e instanceof Error ? e.message : 'Error desconocido';
    await db.from('estudios_mercado').update({ estado: 'error', error: msg.slice(0, 500), actualizado: new Date().toISOString() }).eq('id', id);
    return { ok: false, error: msg };
  }
}

/** Para after(): crea el estudio de una propiedad recién registrada y lo procesa en segundo plano. */
export async function iniciarEstudioAutomatico(propiedadId: string): Promise<void> {
  try {
    const id = await crearEstudioPendiente(propiedadId, 'auto');
    if (id) await ejecutarEstudio(id, { buscar: true });
  } catch (e) { console.error('iniciarEstudioAutomatico', propiedadId, e); }
}

/** Reintenta los que quedaron 'pendiente' o 'generando' atascados (lo llama el cron diario). */
export async function procesarPendientes(limite = 3): Promise<number> {
  const db = supabaseServidor();
  const hace = new Date(Date.now() - MINUTOS_ATASCADO * 60000).toISOString();
  const { data } = await db.from('estudios_mercado').select('id').or(`estado.eq.pendiente,and(estado.eq.generando,actualizado.lt.${hace})`).order('creado').limit(limite);
  let n = 0;
  for (const e of data ?? []) { await ejecutarEstudio(e.id as string, { buscar: true }); n++; }
  return n;
}

/** Enlace temporal para abrir el PDF de un estudio. */
export async function enlacePdf(id: string, segundos = 600): Promise<string | null> {
  const f = await leerFila(id);
  if (!f?.pdf_path) return null;
  const { data } = await supabaseServidor().storage.from(BUCKET_ESTUDIOS).createSignedUrl(f.pdf_path, segundos);
  return data?.signedUrl ?? null;
}

/** Descarga el PDF guardado (para adjuntarlo a un correo). */
export async function bajarPdf(id: string): Promise<Buffer | null> {
  const f = await leerFila(id);
  if (!f?.pdf_path) return null;
  const { data } = await supabaseServidor().storage.from(BUCKET_ESTUDIOS).download(f.pdf_path);
  return data ? Buffer.from(await data.arrayBuffer()) : null;
}
