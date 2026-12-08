import { z } from 'zod';
import type { Campo, Formulario } from '@/lib/formularios';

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
      return z.string().trim().max(200).pipe(z.email());
    case 'tel':
      return z
        .string()
        .max(40)
        .transform((s) => s.replace(/\D/g, ''))
        .pipe(z.string().min(8).max(15));
    case 'numero':
      return z.number().finite().min(0).max(1e12);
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

/** Llaves que acepta un campo (la cuadrícula usa una llave por fila). */
export function llavesDe(c: Campo): string[] {
  return c.tipo === 'grid' ? c.filas!.map((f) => `${c.t} [${f}]`) : [c.t];
}

export function crearValidador(def: Formulario) {
  const shape: Record<string, z.ZodType> = {};
  for (const paso of def.pasos) {
    for (const c of paso.campos) {
      const base = validadorCampo(c);
      for (const k of llavesDe(c)) shape[k] = c.req ? base : base.optional();
    }
  }
  return z.object(shape).strict();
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
  const limpio: RespuestasLimpias = {};
  for (const [k, val] of Object.entries(r.data as Record<string, unknown>)) {
    if (val === undefined) continue;
    limpio[k] = Array.isArray(val) ? val.join(', ') : (val as string | number);
  }
  return { ok: true, respuestas: limpio };
}
