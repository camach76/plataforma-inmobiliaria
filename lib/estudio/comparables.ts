import 'server-only';
import { TIPO_HERRAMIENTA_BUSQUEDA } from '@/lib/radar/config';
import { correr } from '@/lib/radar/claude';
import { fuentesActivas } from '@/lib/radar/correr';
import { extraerObjeto } from '@/lib/inversion/estadisticas';
import { RESPUESTA_ESTUDIO_WEB, leerAnunciosWeb } from '@/lib/estudio/anuncios';
import {
  TOLERANCIA_M2_PROPIAS, TOLERANCIA_M2_WEB, dentroDeM2, modoDe, normalizarComparable,
} from '@/lib/estudio/calculo';
import type { Comparable, Sujeto } from '@/lib/estudio/tipos';
import { supabaseServidor } from '@/lib/supabase/servidor';

/** Máximo de búsquedas web por estudio: ESTUDIO_MAX_BUSQUEDAS (3 si no se pone). */
export function maxBusquedasEstudio(): number {
  const n = Number(process.env.ESTUDIO_MAX_BUSQUEDAS);
  return Number.isFinite(n) && n >= 0 ? Math.min(Math.floor(n), 10) : 3;
}

/**
 * a) Propiedades propias (abiertas y exclusivas) del mismo tipo y zona, ±30 % de m².
 * Se leen SOLO columnas seguras: nunca condominio, dirección ni datos del propietario.
 */
export async function comparablesPropios(s: Sujeto, tc: number, ahora: number, excluirId?: string | null): Promise<Comparable[]> {
  const modo = modoDe(s.operacion);
  const { data, error } = await supabaseServidor()
    .from('propiedades')
    .select('id, creado, tipo, zona, operacion, moneda, precio, precio_renta, moneda_renta, dormitorios, m2_construccion')
    .eq('tipo', s.tipo).eq('zona', s.zona)
    .in('estado', ['Publicada', 'Esperando fotos']);
  if (error) throw new Error('No se pudieron leer las propiedades propias: ' + error.message);
  const salida: Comparable[] = [];
  for (const f of data ?? []) {
    if (f.id === excluirId) continue;
    const m2 = Number(f.m2_construccion);
    if (!dentroDeM2(m2, s.m2c, TOLERANCIA_M2_PROPIAS)) continue;
    const esVenta = modo === 'venta';
    if (esVenta && f.operacion === 'Rentar') continue;
    if (!esVenta && f.operacion === 'Vender') continue;
    const precio = esVenta ? f.precio : (f.operacion === 'Rentar' ? f.precio : f.precio_renta);
    const moneda = esVenta ? f.moneda : (f.operacion === 'Rentar' ? f.moneda : f.moneda_renta);
    const c = normalizarComparable({
      origen: 'propia', portal: 'INMOBO', url: null, tipo: f.tipo ?? s.tipo, zona: f.zona ?? s.zona, m2, dormitorios: f.dormitorios,
      precio: precio == null ? null : Number(precio), moneda, fechaPublicacion: f.creado,
    }, s.moneda, tc, ahora);
    if (c) salida.push(c);
  }
  return salida;
}

/** b) Portales públicos con búsqueda web (Claude + web_search). Devuelve los anuncios válidos y cuántas búsquedas se usaron. */
export async function comparablesWeb(s: Sujeto, tc: number, ahora: number): Promise<{ lista: Comparable[]; busquedas: number }> {
  const max = maxBusquedasEstudio();
  if (max < 1) return { lista: [], busquedas: 0 };
  const fuentes = await fuentesActivas();
  if (!fuentes.length) return { lista: [], busquedas: 0 };
  const dominios = fuentes.map((f) => f.dominio);
  const modo = modoDe(s.operacion);
  const m2 = s.m2c ?? null;
  const rango = m2 ? `entre ${Math.round(m2 * (1 - TOLERANCIA_M2_WEB))} y ${Math.round(m2 * (1 + TOLERANCIA_M2_WEB))} m² de construcción` : 'de tamaño parecido';

  const system = `Eres analista de mercado inmobiliario de INMOBO en Guatemala. Buscas en portales públicos anuncios VIGENTES de ${modo === 'venta' ? 'VENTA' : 'RENTA'} de propiedades parecidas a una dada, para estimar el precio por m². Solo búsqueda web en páginas públicas.

Reglas estrictas:
- Solo anuncios de ${modo === 'venta' ? 'venta (no renta)' : 'renta (no venta)'}, de UNA propiedad individual (no listas de resultados).
- Parecidos: mismo tipo, misma zona o colonia, ${rango}.
- Busca entre 8 y 15 anuncios. Si hay menos, devuelve los que haya.
- Para cada anuncio: "url" exacto, "fuente" (nombre del portal), "tipo", "zona", "precio" (solo el número publicado${modo === 'renta' ? ', renta mensual' : ''}), "moneda" ("US$" o "Q"), "m2" (metros de CONSTRUCCIÓN publicados), "unidad_m2" ("m²" o "varas²" según lo publicado), "dormitorios" (número o null) y "fecha_publicacion" (AAAA-MM-DD si el anuncio la muestra; si no, null).
- Si el anuncio no publica el precio o los m², NO lo incluyas. Nunca inventes ni estimes ningún dato.

Tu respuesta final debe ser ÚNICAMENTE un objeto JSON, sin texto antes ni después:
{"anuncios":[{"url":"...","fuente":"...","tipo":"Apartamento","zona":"Zona 14","precio":350000,"moneda":"US$","m2":120,"unidad_m2":"m²","dormitorios":2,"fecha_publicacion":null}]}
Si no encuentras nada, responde {"anuncios":[]}.`;
  const mensaje = `Busca anuncios de ${modo === 'venta' ? 'venta' : 'renta'} parecidos a esta propiedad:\n- Tipo: ${s.tipo}\n- Zona: ${s.zona}${m2 ? `\n- Construcción: ${m2} m²` : ''}${s.m2t ? `\n- Terreno: ${s.m2t} m²` : ''}${s.dormitorios ? `\n- Dormitorios: ${s.dormitorios}` : ''}${s.banos ? `\n- Baños: ${s.banos}` : ''}${s.parqueos ? `\n- Parqueos: ${s.parqueos}` : ''}`;

  const r = await correr({
    system, mensaje, maxTokens: 12000,
    herramientas: [{
      type: TIPO_HERRAMIENTA_BUSQUEDA, name: 'web_search', max_uses: max, allowed_domains: dominios,
      user_location: { type: 'approximate', city: 'Guatemala City', region: 'Guatemala', timezone: 'America/Guatemala' },
    }],
  });
  const crudo = RESPUESTA_ESTUDIO_WEB.safeParse(extraerObjeto(r.texto));
  if (!crudo.success) throw new Error('La respuesta de la búsqueda no tuvo el formato esperado.');
  const lista: Comparable[] = [];
  for (const a of leerAnunciosWeb(crudo.data.anuncios, dominios, s.tipo, s.zona)) {
    const c = normalizarComparable(a, s.moneda, tc, ahora);
    if (c && dentroDeM2(c.m2, m2, TOLERANCIA_M2_WEB)) lista.push(c);
  }
  return { lista, busquedas: r.consumo.busquedas };
}


