import { z } from 'zod';
import { FORM_PROPIETARIO } from '@/lib/formularios';
import type { Campo } from '@/lib/formularios';

/** Llaves del formulario del propietario que el Radar nunca guarda (datos personales o confidenciales). */
const EXCLUIDAS = new Set([
  'Nombre completo', 'Número de WhatsApp', 'Correo electrónico', 'Dirección exacta', 'Precio mínimo que aceptaría',
]);

export const CAMPOS_DATOS: Campo[] = FORM_PROPIETARIO.pasos.flatMap((p) => p.campos).filter((c) => !EXCLUIDAS.has(c.t));
const POR_LLAVE = new Map(CAMPOS_DATOS.map((c) => [c.t, c]));

const sinTildes = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

function aNumero(x: unknown): number | null {
  if (typeof x === 'number') return Number.isFinite(x) && x >= 0 ? x : null;
  const s = String(x ?? '').replace(/[^0-9.]/g, '');
  if (s === '' || s === '.') return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

function aOpcion(c: Campo, x: unknown): string | null {
  const s = String(x ?? '').trim();
  if (!s) return null;
  if (c.t === 'Moneda') {
    if (/us|\$|d[oó]lar/i.test(s) && !/^q/i.test(s)) return 'Dólares (US$)';
    if (/^q|quetzal/i.test(s)) return 'Quetzales (Q)';
    return null;
  }
  if (c.t === '¿Quiere vender o rentar?') {
    if (/rent|alquil/i.test(s) && /vent|compr/i.test(s)) return 'Cualquiera de las dos';
    if (/rent|alquil/i.test(s)) return 'Rentar';
    if (/vent|compr/i.test(s)) return 'Vender';
    return null;
  }
  const hallada = c.ops!.find((o) => sinTildes(o) === sinTildes(s));
  return hallada ?? null;
}

export type DatosAnuncio = Record<string, string | number>;

/**
 * Deja solo llaves del formulario del propietario con valores válidos.
 * Lo que no encaja se omite: nunca se inventa ni se adivina un valor.
 */
export function normalizarDatos(crudo: unknown): DatosAnuncio {
  const salida: DatosAnuncio = {};
  if (typeof crudo !== 'object' || crudo === null || Array.isArray(crudo)) return salida;
  for (const [llave, valor] of Object.entries(crudo as Record<string, unknown>)) {
    const c = POR_LLAVE.get(llave);
    if (!c || valor == null || valor === '') continue;
    switch (c.tipo) {
      case 'numero': {
        const n = aNumero(valor);
        if (n != null && n <= 1e12) salida[llave] = n;
        break;
      }
      case 'una': {
        const o = aOpcion(c, valor);
        if (o) salida[llave] = o;
        break;
      }
      case 'varias': {
        const lista = Array.isArray(valor) ? valor : String(valor).split(/\s*,\s*/);
        const validas = c.ops!.filter((o) => lista.some((x) => sinTildes(String(x)) === sinTildes(o)));
        if (validas.length) salida[llave] = validas.join(', ');
        break;
      }
      case 'escala': {
        const n = Math.round(Number(valor));
        if (n >= 1 && n <= 5) salida[llave] = n;
        break;
      }
      case 'texto':
        salida[llave] = String(valor).trim().slice(0, 200);
        break;
      case 'parrafo':
        salida[llave] = String(valor).trim().slice(0, 2000);
        break;
      default:
        break;
    }
  }
  return salida;
}

export type Anuncio = {
  url: string;
  fuente: string;
  titulo: string;
  contacto: string | null;
  resumen: string | null;
  datos: DatosAnuncio;
};

const texto = (max: number) => z.string().trim().min(1).max(max);
const esquemaAnuncio = z.object({
  url: z.string().trim().max(2000).pipe(z.url({ protocol: /^https?$/ })),
  fuente: texto(80),
  titulo: texto(200),
  contacto: z.string().trim().max(300).nullish(),
  resumen: z.string().trim().max(800).nullish(),
  datos: z.record(z.string(), z.unknown()),
});

export function hostDe(url: string): string {
  try { return new URL(url).hostname.replace(/^www\./, '').toLowerCase(); } catch { return ''; }
}

export function dominioPermitido(url: string, dominios: string[]): boolean {
  const h = hostDe(url);
  return !!h && dominios.some((d) => h === d.toLowerCase() || h.endsWith('.' + d.toLowerCase()));
}

/**
 * Valida con zod el arreglo que devuelve Claude. Descarta lo que no cumpla:
 * sin url válida, de un dominio no permitido (si se pasa la lista), sin datos útiles o repetido.
 */
export function validarAnuncios(crudo: unknown, dominiosPermitidos?: string[]): { validos: Anuncio[]; descartados: number } {
  if (!Array.isArray(crudo)) return { validos: [], descartados: 0 };
  const vistos = new Set<string>();
  const validos: Anuncio[] = [];
  let descartados = 0;
  for (const item of crudo) {
    const r = esquemaAnuncio.safeParse(item);
    if (!r.success) { descartados++; continue; }
    const a = r.data;
    const datos = normalizarDatos(a.datos);
    const clave = a.url.replace(/#.*$/, '').replace(/\/$/, '');
    if (vistos.has(clave) || Object.keys(datos).length < 2) { descartados++; continue; }
    if (dominiosPermitidos && !dominioPermitido(a.url, dominiosPermitidos)) { descartados++; continue; }
    vistos.add(clave);
    validos.push({ url: a.url, fuente: a.fuente, titulo: a.titulo, contacto: a.contacto || null, resumen: a.resumen || null, datos });
  }
  return { validos, descartados };
}

/** Saca el arreglo JSON del texto final de Claude (con o sin bloque ```json). */
export function extraerJson(textoFinal: string): unknown {
  const cerca = textoFinal.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const base = cerca ? cerca[1] : textoFinal;
  const i = base.indexOf('[');
  const j = base.lastIndexOf(']');
  if (i < 0 || j <= i) return null;
  try { return JSON.parse(base.slice(i, j + 1)); } catch { return null; }
}

/** Teléfono (solo dígitos) tomado del contacto publicado, si trae uno de Guatemala utilizable. */
export function telefonoDeContacto(contacto: string | null): string | null {
  if (!contacto) return null;
  const m = contacto.match(/(?:\+?502[\s.-]*)?([2-7]\d{3}[\s.-]?\d{4})/);
  if (!m) return null;
  return '502' + m[1].replace(/\D/g, '');
}

/** Los anuncios pegados solo como texto (sin link) se guardan con este dominio de relleno; no es un link real. */
export const DOMINIO_TEXTO_PEGADO = 'texto-pegado.local';
export const esUrlReal = (url: string) => hostDe(url) !== DOMINIO_TEXTO_PEGADO && /^https?:\/\//.test(url);
