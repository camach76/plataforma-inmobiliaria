import { z } from 'zod';
import { esCorreoValido, soloDigitos } from '@/lib/campos';
import { type Campo, type Formulario, type Resp, MONEDAS, limpiarOcultos, llaveMoneda, llavesDe } from '@/lib/formularios';

export { llavesDe };

/**
 * Construye con zod el validador de un formulario a partir de su definición.
 * Rechaza llaves desconocidas, opciones que no existen, textos largos, teléfonos
 * de menos de 8 dígitos y correos inválidos.
 */
function validadorCampo(c: Campo): z.ZodType {
  switch (c.tipo) {
    case 'texto':
      return z.string().trim().min(1).max(200);
    case 'parrafo':
      return z.string().trim().min(1).max(2000);
    case 'email':
      return z.string().trim().max(200).pipe(z.email()).refine(esCorreoValido, 'Correo inválido');
    case 'tel8':
      // Guatemala: exactamente 8 dígitos. Se guarda con el código de país (502) para WhatsApp.
      return z
        .string()
        .max(40)
        .transform((s) => soloDigitos(s))
        .pipe(z.string().regex(/^\d{8}$/, 'El teléfono debe tener 8 dígitos'))
        .transform((d) => `502${d}`);
    case 'tel':
      return z
        .string()
        .max(40)
        .transform((s) => s.replace(/\D/g, ''))
        .pipe(z.string().min(8).max(15));
    case 'numero': {
      let n = c.entero ? z.number().int() : z.number().finite();
      n = n.min(c.min ?? 0).max(c.max ?? 1e12);
      return n;
    }
    case 'dinero':
      return z.number().finite().min(0).max(1e12);
    case 'medida':
      return z.number().finite().gt(0).max(1e9);
    case 'lista':
      // 1 al 10 y "10+"
      return z.union([z.number().int().min(1).max(10), z.literal('10+')]);
    case 'casilla':
      return z.literal('Sí');
    case 'banco':
      return z.string().trim().min(1).max(100);
    case 'nota':
      return z.never();
    case 'escala':
      return z.number().int().min(1).max(5);
    case 'una':
      return z.enum(c.ops as [string, ...string[]]);
    case 'varias':
      return z
        .array(z.enum(c.ops as [string, ...string[]]))
        .min(1)
        .max(c.ops!.length)
        .transform((a) => [...new Set(a)]);
    case 'grid':
      return z.enum(c.cols as [string, ...string[]]);
  }
}

export function crearValidador(def: Formulario) {
  const shape: Record<string, z.ZodType> = {};
  for (const paso of def.pasos) {
    for (const c of paso.campos) {
      if (c.tipo === 'nota' || c.derivado) continue; // no vienen del navegador
      const base = validadorCampo(c);
      // Lo condicional se exige después (solo si está visible); lo oculto nunca es obligatorio.
      const obligatorio = c.req && !c.si && !c.oculto;
      if (c.tipo === 'grid') {
        for (const k of llavesDe(c)) shape[k] = obligatorio ? base : base.optional();
      } else {
        shape[c.t] = obligatorio ? base : base.optional();
      }
      // Moneda y unidad propias de un monto o una medida
      if (c.tipo === 'dinero' && !c.moneda) shape[llaveMoneda(c)] = z.enum(MONEDAS as [string, ...string[]]).optional();
      if (c.tipo === 'medida' && !c.unidad) shape[`${c.t} [unidad]`] = z.string().max(20).optional();
    }
  }
  return z.object(shape).strict();
}

/** Campos obligatorios y visibles (con lo ya respondido) que no tienen respuesta. */
export function camposFaltantes(def: Formulario, r: Resp): { t: string; nombre: string }[] {
  const faltan: { t: string; nombre: string }[] = [];
  for (const paso of def.pasos) {
    for (const c of paso.campos) {
      if (!c.req || !c.si || c.oculto || c.derivado || c.tipo === 'nota') continue;
      if (!c.si(r)) continue;
      const v = r[c.t];
      if (v == null || v === '' || (Array.isArray(v) && !v.length)) faltan.push({ t: c.t, nombre: c.etiqueta ?? c.t });
    }
  }
  return faltan;
}

export type RespuestasLimpias = Record<string, string | number>;

export type ResultadoValidacion =
  | { ok: true; respuestas: RespuestasLimpias }
  | { ok: false; error: string; campos: string[] };

const validadores = new WeakMap<Formulario, ReturnType<typeof crearValidador>>();

/** Valida lo que llega del navegador y lo deja listo para guardar (casillas múltiples como "a, b"). */
export function validarRespuestas(def: Formulario, entrada: unknown): ResultadoValidacion {
  if (typeof entrada !== 'object' || entrada === null || Array.isArray(entrada)) {
    return { ok: false, error: 'El formulario llegó vacío.', campos: [] };
  }
  let schema = validadores.get(def);
  if (!schema) {
    schema = crearValidador(def);
    validadores.set(def, schema);
  }
  const r = schema.safeParse(entrada);
  if (!r.success) {
    const campos = [...new Set(r.error.issues.map((i) => String(i.path[0] ?? '')).filter(Boolean))];
    return {
      ok: false,
      error: campos.length ? `Revise estos campos: ${campos.slice(0, 4).join('; ')}.` : 'Hay datos que no pudimos entender.',
      campos,
    };
  }
  // Se quitan las respuestas de lo que quedó oculto y se exige lo condicional que sí se ve
  const datos = limpiarOcultos(def, r.data as Resp);
  const faltan = camposFaltantes(def, datos);
  if (faltan.length) {
    return { ok: false, error: `Revise estos campos: ${faltan.slice(0, 4).map((f) => f.nombre).join('; ')}.`, campos: faltan.map((f) => f.t) };
  }
  const limpio: RespuestasLimpias = {};
  for (const [k, val] of Object.entries(datos as Record<string, unknown>)) {
    if (val === undefined) continue;
    limpio[k] = Array.isArray(val) ? val.join(', ') : (val as string | number);
  }
  return { ok: true, respuestas: limpio };
}
