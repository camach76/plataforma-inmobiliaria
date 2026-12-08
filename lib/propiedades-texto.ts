// Funciones de texto que se pueden usar también en el navegador (sin acceso al servidor).
import { dinero } from '@/lib/formato';

type Base = { tipo: string; condominio: string; moneda: string; precio: number | null; operacion: string };

export function tituloDe(p: Base): string {
  return p.tipo + (p.condominio ? ' · ' + p.condominio : '');
}

export function precioTexto(p: Base): string {
  return dinero(p.moneda, p.precio) + (p.operacion === 'Rentar' ? ' / mes' : '');
}
