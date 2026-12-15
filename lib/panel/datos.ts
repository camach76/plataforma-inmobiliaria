import 'server-only';
import { headers } from 'next/headers';
import { CONFIG, type Respuestas, evaluar, lista, simbolo, textoPresupuesto } from '@/lib/sintonia';
import { supabaseServidor, urlFoto } from '@/lib/supabase/servidor';
import { obtenerTipoCambio } from '@/lib/tipo-cambio';
import type { TipoCambio } from '@/lib/moneda';
import {
  type FilaHistorial, type PanelComprador, type PanelPropiedad, type PanelSintonia,
  compradorActivo, propiedadActiva,
} from '@/lib/panel/tipos';

const txt = (x: unknown) => (x == null ? '' : String(x));
const num = (x: unknown): number | null => {
  if (typeof x === 'number') return x;
  const s = txt(x).replace(/[^0-9.]/g, '');
  return s === '' ? null : Number(s);
};

export type DatosPanel = {
  propiedades: PanelPropiedad[];
  compradores: PanelComprador[];
  sintonias: PanelSintonia[];
  historial: FilaHistorial[];
  tipoCambio: number;
  tipoCambioInfo: TipoCambio;
  origen: string;
};

/** Dirección pública del sitio (para armar los links de fotos y de propiedades). */
export async function origenActual(): Promise<string> {
  const h = await headers();
  const host = h.get('x-forwarded-host') ?? h.get('host');
  if (!host) return '';
  return `${h.get('x-forwarded-proto') ?? 'http'}://${host}`;
}

/** Todo lo que necesita el panel. Solo debe llamarse después de requerirEquipo(). */
export async function cargarDatosPanel(): Promise<DatosPanel> {
  const db = supabaseServidor();
  const [pr, fo, co, hi] = await Promise.all([
    db.from('propiedades').select('*').order('creado', { ascending: false }),
    db.from('fotos').select('propiedad_id, ruta, orden').order('orden', { ascending: true }),
    db.from('compradores').select('*').order('creado', { ascending: false }),
    db.from('historial').select('creado, tipo, ref_id, estado_anterior, estado_nuevo').order('creado', { ascending: false }).limit(2000),
  ]);
  for (const r of [pr, fo, co, hi]) if (r.error) throw new Error('No se pudo leer el panel: ' + r.error.message);

  const fotos = new Map<string, string[]>();
  for (const f of fo.data ?? []) {
    const a = fotos.get(f.propiedad_id) ?? [];
    a.push(urlFoto(f.ruta));
    fotos.set(f.propiedad_id, a);
  }

  // Avalúo y estudio de mercado viven en un almacenamiento privado: el equipo los abre con un enlace temporal
  const firmar = async (ruta: unknown): Promise<string> => {
    if (typeof ruta !== 'string' || !ruta) return '';
    const { data } = await db.storage.from('documentos').createSignedUrl(ruta, 3600);
    return data?.signedUrl ?? '';
  };
  const enlaces = new Map<string, [string, string]>();
  await Promise.all((pr.data ?? []).filter((p) => p.avaluo_archivo || p.estudio_archivo).map(async (p) => {
    enlaces.set(p.id, [await firmar(p.avaluo_archivo), await firmar(p.estudio_archivo)]);
  }));

  const propiedades: PanelPropiedad[] = (pr.data ?? []).map((p) => {
    const r = (p.respuestas ?? {}) as Record<string, unknown>;
    return {
      id: p.id,
      fecha: p.creado,
      estado: p.estado,
      estadoFecha: p.estado_fecha,
      privado: p.privado,
      visibilidad: p.visibilidad === 'exclusiva' ? 'exclusiva' : 'abierta',
      revisada: p.revisada !== false,
      operacion: txt(p.operacion),
      tipo: txt(p.tipo),
      zona: txt(p.zona),
      condominio: txt(p.condominio),
      moneda: simbolo(p.moneda),
      precio: p.precio,
      precioQ: p.precio_q,
      precioMinimo: num(r['Precio mínimo que aceptaría']),
      direccion: txt(r['Dirección exacta']),
      servicio: txt(r['¿Qué tipo de servicio le interesa?']),
      condominioNota: txt(p.condominio),
      precioRenta: p.precio_renta ?? null,
      monedaRenta: simbolo(p.moneda_renta ?? p.moneda),
      bancoHipoteca: txt(r['¿Con qué banco?'] === 'Otro' ? r['¿Cuál otro banco?'] : r['¿Con qué banco?']),
      abogado: txt(r['¿Tiene abogado de confianza?']),
      fotosDespues: !!p.fotos_despues,
      fotosProfesionales: !!p.fotos_profesionales,
      estudioInmobo: txt(r['¿Desea que INMOBO le haga un estudio de mercado para definir el precio?'] ?? r['¿Desea que ATRIO le haga un estudio de mercado para definir el precio?']),
      avaluoUrl: enlaces.get(p.id)?.[0] ?? '',
      estudioUrl: enlaces.get(p.id)?.[1] ?? '',
      correo: txt(p.propietario_correo),
      correoGoogle: txt(p.propietario_correo_google),
      propietario: txt(p.propietario_nombre),
      telefono: txt(p.propietario_telefono),
      tokenFotos: p.token_fotos,
      fotos: fotos.get(p.id) ?? [],
    };
  });

  const compradores: PanelComprador[] = (co.data ?? []).map((c) => {
    const r = (c.respuestas ?? {}) as Respuestas;
    return {
      id: c.id,
      fecha: c.creado,
      estado: c.estado,
      estadoFecha: c.estado_fecha,
      nombre: txt(c.nombre),
      telefono: txt(c.telefono),
      correo: txt(c.correo),
      operacion: txt(c.operacion),
      busca: textoPresupuesto(r),
      zonas: lista(r, '¿En qué zonas o municipios sí buscaría?'),
      plazo: txt(r['¿Para cuándo necesita mudarse o cerrar el trato?']),
      pago: txt(r['¿Cómo pagaría la propiedad?']),
      estiloVida: txt(r['Cuéntenos cómo es un día normal en su casa ideal']),
      presupuestoMaxQ: c.presupuesto_max_q,
    };
  });

  // Sintonía al vuelo: compradores activos × propiedades activas
  const respProp = new Map((pr.data ?? []).map((p) => [p.id, p.respuestas as Respuestas]));
  const respComp = new Map((co.data ?? []).map((c) => [c.id, c.respuestas as Respuestas]));
  const tcActual = await obtenerTipoCambio();
  const sintonias: PanelSintonia[] = [];
  for (const c of compradores.filter(compradorActivo)) {
    for (const p of propiedades.filter(propiedadActiva)) {
      const res = evaluar(respComp.get(c.id)!, respProp.get(p.id)!, tcActual.valor);
      if (!res) continue;
      if (res.tipo === 'Match' ? res.score < 60 : res.score < CONFIG.umbralCasiMatch) continue;
      sintonias.push({ compradorId: c.id, propiedadId: p.id, score: res.score, tipo: res.tipo === 'Match' ? 'Sintonía' : 'Casi', explicacion: res.explicacion });
    }
  }
  sintonias.sort((a, b) => b.score - a.score);

  return {
    propiedades, compradores, sintonias,
    historial: (hi.data ?? []) as FilaHistorial[],
    tipoCambio: tcActual.valor,
    tipoCambioInfo: tcActual,
    origen: await origenActual(),
  };
}
