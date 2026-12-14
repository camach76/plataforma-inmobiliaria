'use server';

import { randomUUID } from 'node:crypto';
import { after } from 'next/server';
import { EXTENSIONES_DOCUMENTO, MAX_BYTES_DOCUMENTO, extensionDocumento } from '@/lib/campos';
import { FORM_COMPRADOR, FORM_PROPIETARIO, MAX_FOTOS, incluyeVenta } from '@/lib/formularios';
import { prepararPropiedad } from '@/lib/propietario';
import { propiedadConToken } from '@/lib/fotos-servidor';
import { type PropiedadPublica, COLUMNAS, type Fila, aPublica, fotosDe } from '@/lib/propiedades';
import { CONFIG, type Respuestas, aQ, etiquetaTipo, evaluar, num, textoPresupuesto, v } from '@/lib/sintonia';
import { iniciarEstudio } from '@/lib/inversion/mercado';
import { buscarParaComprador } from '@/lib/radar/correr';
import { googleDisponible } from '@/lib/cuenta/google';
import { iniciarEstudioAutomatico } from '@/lib/estudio/motor';
import { asegurarPerfil } from '@/lib/cuenta/perfil';
import { usuarioActual } from '@/lib/cuenta/sesion';
import { miembroActual } from '@/lib/panel/auth';
import { supabaseServidor } from '@/lib/supabase/servidor';
import { obtenerTipoCambio } from '@/lib/tipo-cambio';
import { type RespuestasLimpias, validarRespuestas } from '@/lib/validacion';

const SINTONIA_MIN = 60; // mismo criterio que la demo
const CASI_MIN = 50;

export type SintoniaPublica = {
  score: number;
  tipo: 'Sintonía' | 'Casi sintonía';
  explicacion: string;
  propiedad: PropiedadPublica;
};

export type RespuestaComprador =
  | { ok: true; nombre: string; resumen: string; sintonias: SintoniaPublica[] }
  | { ok: false; error: string; campos?: string[] };

export type RespuestaPropietario =
  | { ok: true; id: string; token: string; nombre: string; interesados: number; privado: boolean; exclusiva: boolean }
  | { ok: false; error: string; campos?: string[] };

const ERROR_GENERICO = 'No pudimos guardar sus datos en este momento. Intente de nuevo en unos minutos.';

/* ------------------------------------------------------------------ */
/* Comprador                                                           */
/* ------------------------------------------------------------------ */

export async function registrarComprador(entrada: unknown): Promise<RespuestaComprador> {
  const val = validarRespuestas(FORM_COMPRADOR, entrada);
  if (!val.ok) return val;
  const r = val.respuestas as Respuestas;

  const min = num(r, 'Presupuesto mínimo');
  const max = num(r, 'Presupuesto máximo');
  if (min != null && max != null && min > max) {
    return { ok: false, error: 'El presupuesto mínimo no puede ser mayor que el máximo.', campos: ['Presupuesto mínimo', 'Presupuesto máximo'] };
  }

  try {
    const db = supabaseServidor();
    const tc = (await obtenerTipoCambio()).valor;
    const { data, error } = await db
      .from('compradores')
      .insert({
        respuestas: val.respuestas,
        nombre: String(r['Nombre completo']),
        telefono: String(r['Número de WhatsApp']),
        correo: String(r['Correo electrónico']),
        operacion: String(r['¿Busca comprar o rentar?']),
        presupuesto_max_q: aQ(max, v(r, 'Moneda de su presupuesto'), tc),
      })
      .select('id')
      .single();
    if (error || !data) throw error ?? new Error('sin datos');
    await db.from('historial').insert({ tipo: 'comprador', ref_id: data.id, estado_anterior: null, estado_nuevo: 'Activo' });

    // El Radar busca en el mercado en segundo plano: el comprador no espera por esto
    const compradorId = data.id as string;
    after(async () => { await buscarParaComprador(compradorId, 'registro'); });


    // Cruce con las propiedades Publicadas y no privadas
    const { data: filas, error: eProp } = await db
      .from('propiedades')
      .select(COLUMNAS)
      .eq('estado', 'Publicada')
      .eq('privado', false)
      .neq('visibilidad', 'exclusiva');
    if (eProp) throw eProp;
    const props = (filas ?? []) as Fila[];
    const fotos = await fotosDe(props.map((p) => p.id));

    const sintonias: SintoniaPublica[] = [];
    for (const f of props) {
      const res = evaluar(r, f.respuestas as Respuestas, tc);
      if (!res) continue;
      if (res.tipo === 'Match' ? res.score < SINTONIA_MIN : res.score < CASI_MIN) continue;
      sintonias.push({ score: res.score, tipo: etiquetaTipo(res.tipo), explicacion: res.explicacion, propiedad: aPublica(f, fotos.get(f.id) ?? []) });
    }
    sintonias.sort((a, b) => b.score - a.score);

    return {
      ok: true,
      nombre: String(r['Nombre completo']).split(' ')[0],
      resumen: textoPresupuesto(r),
      sintonias: sintonias.slice(0, 6),
    };
  } catch (e) {
    console.error('registrarComprador', e);
    return { ok: false, error: ERROR_GENERICO };
  }
}

/* ------------------------------------------------------------------ */
/* Propietario                                                         */
/* ------------------------------------------------------------------ */

export async function registrarPropietario(entrada: unknown): Promise<RespuestaPropietario> {
  const val = validarRespuestas(FORM_PROPIETARIO, entrada);
  if (!val.ok) return val;
  const r = val.respuestas as Respuestas;
  const rl: RespuestasLimpias = val.respuestas;

  const precio = num(r, 'Precio que espera');
  const minimo = num(r, 'Precio mínimo que aceptaría');
  if (incluyeVenta(rl) && precio != null && minimo != null && minimo > precio) {
    return { ok: false, error: 'El precio mínimo no puede ser mayor que el precio de venta.', campos: ['Precio mínimo que aceptaría'] };
  }

  // Con Google activado, el propietario entra primero (así puede seguir su propiedad en /mi-cuenta).
  // El equipo registra propiedades de clientes sin cuenta; si Google no está activado, se envía sin login como antes.
  const equipo = await miembroActual();
  const yo = equipo ? null : await usuarioActual();
  if (!equipo && !yo && (await googleDisponible())) {
    return { ok: false, error: 'Para publicar y seguir su propiedad, entre con su cuenta de Google.' };
  }

  try {
    const db = supabaseServidor();
    const tc = (await obtenerTipoCambio()).valor;
    // Si el correo del formulario es distinto al de Google, se guardan los dos
    const fila = { ...prepararPropiedad(rl, tc), ...(yo ? { propietario_id: yo.id, propietario_correo_google: yo.correo } : {}) };
    if (yo) await asegurarPerfil(yo).catch((e) => console.error('asegurarPerfil', e));
    const { data, error } = await db.from('propiedades').insert(fila).select('id, token_fotos').single();
    if (error || !data) throw error ?? new Error('sin datos');
    await db.from('historial').insert({ tipo: 'propiedad', ref_id: data.id, estado_anterior: null, estado_nuevo: 'Esperando fotos' });

    // Estudio de mercado en segundo plano: el propietario no espera por esto
    const propiedadId = data.id as string;
    after(() => iniciarEstudioAutomatico(propiedadId));

    // Compradores activos con alta sintonía
    const { data: compradores } = await db.from('compradores').select('respuestas').in('estado', ['Activo', 'En negociación']);
    let interesados = 0;
    for (const c of compradores ?? []) {
      const res = evaluar(c.respuestas as Respuestas, fila.respuestas as Respuestas, tc);
      if (res && res.tipo === 'Match' && res.score >= CONFIG.umbral) interesados++;
    }

    return {
      ok: true, id: data.id, token: data.token_fotos, nombre: String(rl['Nombre completo']).split(' ')[0],
      interesados, privado: fila.privado, exclusiva: fila.visibilidad === 'exclusiva',
    };
  } catch (e) {
    console.error('registrarPropietario', e);
    return { ok: false, error: ERROR_GENERICO };
  }
}

/* ------------------------------------------------------------------ */
/* Fotos (URLs firmadas)                                               */
/* ------------------------------------------------------------------ */

export type PermisoFoto = { path: string; token: string };

export async function prepararSubida(id: string, token: string, cantidad: number):
  Promise<{ ok: true; permisos: PermisoFoto[] } | { ok: false; error: string }> {
  const p = await propiedadConToken(id, token);
  if (!p) return { ok: false, error: 'El link de fotos no es válido. Pídanos uno nuevo.' };
  const n = Math.floor(Number(cantidad));
  if (!Number.isFinite(n) || n < 1) return { ok: false, error: 'No hay fotos para subir.' };
  const cupo = MAX_FOTOS - p.fotos;
  if (cupo <= 0) return { ok: false, error: `Ya tiene el máximo de ${MAX_FOTOS} fotos.` };
  const db = supabaseServidor();
  const permisos: PermisoFoto[] = [];
  for (let i = 0; i < Math.min(n, cupo); i++) {
    const path = `propiedades/${p.id}/${randomUUID()}.jpg`;
    const { data, error } = await db.storage.from('fotos').createSignedUploadUrl(path);
    if (error || !data) {
      console.error('createSignedUploadUrl', error);
      return { ok: false, error: 'No pudimos preparar la subida. Intente de nuevo.' };
    }
    permisos.push({ path, token: data.token });
  }
  return { ok: true, permisos };
}

export async function confirmarFotos(id: string, token: string, paths: string[]):
  Promise<{ ok: true; total: number; publicada: boolean } | { ok: false; error: string }> {
  const p = await propiedadConToken(id, token);
  if (!p) return { ok: false, error: 'El link de fotos no es válido.' };
  if (!Array.isArray(paths) || paths.length > MAX_FOTOS) return { ok: false, error: 'Lista de fotos inválida.' };
  const formato = new RegExp(`^propiedades/${p.id}/[0-9a-f-]{36}\\.jpg$`);
  const limpias = [...new Set(paths)].filter((x) => typeof x === 'string' && formato.test(x));

  try {
    const db = supabaseServidor();
    // Solo se registran fotos que de verdad llegaron al almacenamiento
    const { data: existentes, error: eLista } = await db.storage.from('fotos').list(`propiedades/${p.id}`, { limit: 200 });
    if (eLista) throw eLista;
    const nombres = new Set((existentes ?? []).map((f) => f.name));
    const validas = limpias.filter((x) => nombres.has(x.split('/').pop()!));

    const { data: ya } = await db.from('fotos').select('ruta, orden').eq('propiedad_id', p.id);
    const registradas = new Set((ya ?? []).map((f) => f.ruta));
    let orden = Math.max(-1, ...(ya ?? []).map((f) => f.orden)) + 1;
    const nuevas = validas
      .filter((x) => !registradas.has(x))
      .slice(0, Math.max(0, MAX_FOTOS - registradas.size))
      .map((ruta) => ({ propiedad_id: p.id, ruta, orden: orden++ }));
    if (nuevas.length) {
      const { error } = await db.from('fotos').insert(nuevas);
      if (error) throw error;
    }
    const total = registradas.size + nuevas.length;

    // Pasa a Publicada sola con al menos una foto, salvo privada o pausada
    let publicada = p.estado === 'Publicada';
    if (total > 0 && p.estado === 'Esperando fotos' && !p.privado) {
      const { data: cambiada } = await db
        .from('propiedades')
        .update({ estado: 'Publicada', estado_fecha: new Date().toISOString() })
        .eq('id', p.id)
        .eq('estado', 'Esperando fotos')
        .select('id');
      if (cambiada?.length) {
        await db.from('historial').insert({ tipo: 'propiedad', ref_id: p.id, estado_anterior: 'Esperando fotos', estado_nuevo: 'Publicada' });
        publicada = true;
        after(() => iniciarEstudio(p.id)); // estudio de renta de la zona, en segundo plano
      }
    }
    return { ok: true, total, publicada };
  } catch (e) {
    console.error('confirmarFotos', e);
    return { ok: false, error: 'No pudimos registrar las fotos. Intente de nuevo.' };
  }
}

/* ------------------------------------------------------------------ */
/* Documentos (avalúo y estudio de mercado): bucket privado            */
/* ------------------------------------------------------------------ */

export type TipoDocumento = 'avaluo' | 'estudio';
const COLUMNA_DOC: Record<TipoDocumento, 'avaluo_archivo' | 'estudio_archivo'> = { avaluo: 'avaluo_archivo', estudio: 'estudio_archivo' };

export async function prepararDocumento(id: string, token: string, tipo: TipoDocumento, nombre: string, bytes: number):
  Promise<{ ok: true; path: string; token: string } | { ok: false; error: string }> {
  const p = await propiedadConToken(id, token);
  if (!p) return { ok: false, error: 'El link no es válido.' };
  if (tipo !== 'avaluo' && tipo !== 'estudio') return { ok: false, error: 'Tipo de documento inválido.' };
  const ext = extensionDocumento(nombre);
  if (!ext) return { ok: false, error: `Solo se aceptan archivos ${EXTENSIONES_DOCUMENTO.join(', ')}.` };
  if (!Number.isFinite(bytes) || bytes <= 0 || bytes > MAX_BYTES_DOCUMENTO) return { ok: false, error: 'El archivo debe pesar menos de 15 MB.' };
  const path = `propiedades/${p.id}/${tipo}-${randomUUID()}.${ext}`;
  const { data, error } = await supabaseServidor().storage.from('documentos').createSignedUploadUrl(path);
  if (error || !data) {
    console.error('createSignedUploadUrl documentos', error);
    return { ok: false, error: 'No pudimos preparar la subida del documento.' };
  }
  return { ok: true, path, token: data.token };
}

export async function confirmarDocumento(id: string, token: string, tipo: TipoDocumento, path: string):
  Promise<{ ok: true } | { ok: false; error: string }> {
  const p = await propiedadConToken(id, token);
  if (!p) return { ok: false, error: 'El link no es válido.' };
  if (tipo !== 'avaluo' && tipo !== 'estudio') return { ok: false, error: 'Tipo de documento inválido.' };
  const formato = new RegExp(`^propiedades/${p.id}/${tipo}-[0-9a-f-]{36}\\.(${EXTENSIONES_DOCUMENTO.join('|')})$`);
  if (typeof path !== 'string' || !formato.test(path)) return { ok: false, error: 'Documento inválido.' };
  try {
    const db = supabaseServidor();
    const { data: lista, error: eLista } = await db.storage.from('documentos').list(`propiedades/${p.id}`, { limit: 200 });
    if (eLista) throw eLista;
    if (!(lista ?? []).some((f) => f.name === path.split('/').pop())) return { ok: false, error: 'El documento no llegó completo.' };
    const { error } = await db.from('propiedades').update({ [COLUMNA_DOC[tipo]]: path }).eq('id', p.id);
    if (error) throw error;
    return { ok: true };
  } catch (e) {
    console.error('confirmarDocumento', e);
    return { ok: false, error: 'No pudimos registrar el documento.' };
  }
}
