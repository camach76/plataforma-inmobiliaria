// Funciones de texto que se pueden usar también en el navegador (sin acceso al servidor).
import { dinero } from '@/lib/formato';

type Base = { tipo: string; moneda: string; precio: number | null; operacion: string };

/** Título público: nunca lleva el nombre del condominio o edificio (es confidencial). */
export function tituloDe(p: { tipo: string }): string {
  return p.tipo;
}

export function precioTexto(p: Base): string {
  return dinero(p.moneda, p.precio) + (p.operacion === 'Rentar' ? ' / mes' : '');
}
