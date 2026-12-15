// Precalificación: reglas y validación (código puro, se prueba solo).
import { z } from 'zod';
import { esCorreoValido, soloDigitos } from '@/lib/campos';

export const ESTADOS_PRECAL = ['nueva', 'enviada_al_banco', 'precalificado', 'no_califica'] as const;
export type EstadoPrecal = (typeof ESTADOS_PRECAL)[number];
export const ETIQUETA_PRECAL: Record<EstadoPrecal, string> = {
  nueva: 'Nueva', enviada_al_banco: 'Enviada al banco', precalificado: 'Precalificado', no_califica: 'No califica',
};
export const MONEDAS_INGRESO = ['Quetzales (Q)', 'Dólares (US$)'] as const;
export const TEXTO_AUTORIZO = 'Autorizo a INMOBO a compartir estos datos con el banco seleccionado para mi precalificación';

/** NIT de Guatemala: números y un dígito verificador (0-9 o K). Devuelve "1234567-8" o null. */
export function normalizarNit(s: string): string | null {
  const limpio = String(s ?? '').toUpperCase().replace(/[\s-]/g, '');
  if (!/^\d{4,12}[0-9K]$/.test(limpio)) return null;
  return `${limpio.slice(0, -1)}-${limpio.slice(-1)}`;
}

export const esquemaPrecalificacion = z.object({
  propiedadId: z.string().regex(/^[A-Za-z0-9]{3,20}$/),
  banco: z.string().trim().min(2).max(100),
  nombre: z.string().trim().min(3).max(120),
  nit: z.string().max(30).transform((s) => normalizarNit(s)).refine((n): n is string => n !== null, 'NIT inválido'),
  ingresos: z.number().finite().gt(0).max(1e9),
  monedaIngresos: z.enum(MONEDAS_INGRESO),
  telefono: z.string().max(40).transform((s) => soloDigitos(s)).pipe(z.string().regex(/^\d{8}$/, 'El teléfono debe tener 8 dígitos')).transform((d) => `502${d}`),
  correo: z.string().trim().max(200).pipe(z.email()).refine(esCorreoValido, 'Correo inválido'),
  autoriza: z.literal(true),
}).strict();

export type EntradaPrecalificacion = z.input<typeof esquemaPrecalificacion>;
export type PrecalificacionValida = z.output<typeof esquemaPrecalificacion>;
