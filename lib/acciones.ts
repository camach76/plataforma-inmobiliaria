'use server';

import { randomUUID } from 'node:crypto';
import { after } from 'next/server';
import { FORM_COMPRADOR, FORM_PROPIETARIO, MAX_FOTOS } from '@/lib/formularios';
import { propiedadConToken } from '@/lib/fotos-servidor';
import { type PropiedadPublica, COLUMNAS, type Fila, aPublica, fotosDe } from '@/lib/propiedades';
import { CONFIG, type Respuestas, aQ, etiquetaTipo, evaluar, num, textoPresupuesto, v } from '@/lib/sintonia';
import { iniciarEstudio } from '@/lib/inversion/mercado';
import { buscarParaComprador } from '@/lib/radar/correr';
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
  | { ok: true; id: string; token: string; nombre: string; interesados: number; privado: boolean }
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
      .eq('privado', false);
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
  if (precio != null && minimo != null && minimo > precio) {
    return { ok: false, error: 'El precio mínimo no puede ser mayor que el precio que espera.', campos: ['Precio mínimo que aceptaría'] };
  }
  const privado = String(rl['¿Cómo quiere que se muestre?']).startsWith('Listado privado');

  try {
    const db = supabaseServidor();
    const tc = (await obtenerTipoCambio()).valor;
    const { data, error } = await db
      .from('propiedades')
      .insert({
        respuestas: rl,
        privado,
        operacion: String(rl['¿Quiere vender o rentar?']),
        tipo: String(rl['Tipo de propiedad']),
        zona: String(rl['Zona o municipio']),
        condominio: rl['Nombre del condominio o residencial (si aplica)'] ? String(rl['Nombre del condominio o residencial (si aplica)']) : null,
        moneda: String(rl['Moneda']),
        precio,
        precio_q: aQ(precio, rl['Moneda'], tc),
        dormitorios: num(r, 'Dormitorios'),
        banos: num(r, 'Baños completos'),
        parqueos: num(r, 'Parqueos'),
        m2_construccion: num(r, 'Metros cuadrados de construcción'),
        m2_terreno: num(r, 'Metros cuadrados de terreno'),
        propietario_nombre: String(rl['Nombre completo']),
        propietario_telefono: String(rl['Número de WhatsApp']),
        propietario_correo: String(rl['Correo electrónico']),
      })
      .select('id, token_fotos')
      .single();
    if (error || !data) throw error ?? new Error('sin datos');
    await db.from('historial').insert({ tipo: 'propiedad', ref_id: data.id, estado_anterior: null, estado_nuevo: 'Esperando fotos' });

    // Compradores activos con alta sintonía
    const { data: compradores } = await db.from('compradores').select('respuestas').in('estado', ['Activo', 'En negociación']);
    let interesados = 0;
    for (const c of compradores ?? []) {
      const res = evaluar(c.respuestas as Respuestas, r, tc);
      if (res && res.tipo === 'Match' && res.score >= CONFIG.umbral) interesados++;
    }

    return { ok: true, id: data.id, token: data.token_fotos, nombre: String(rl['Nombre completo']).split(' ')[0], interesados, privado };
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
