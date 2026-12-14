// Textos y enlaces del panel que también se usan en el navegador.
import { dinero } from '@/lib/formato';
import type { PanelPropiedad } from '@/lib/panel/tipos';

/** Título para el equipo (lleva el nombre del condominio). Para mensajes a compradores use solo `p.tipo`. */
export const titulo = (p: Pick<PanelPropiedad, 'tipo' | 'condominio'>) => p.tipo + (p.condominio ? ' · ' + p.condominio : '');
export const precioTxt = (p: Pick<PanelPropiedad, 'moneda' | 'precio' | 'operacion'>) =>
  dinero(p.moneda, p.precio) + (p.operacion === 'Rentar' ? ' / mes' : '');

export function hace(iso: string | null, ahora = Date.now()): string {
  if (!iso) return '';
  const s = (ahora - new Date(iso).getTime()) / 1000;
  if (s < 3600) return 'hace ' + Math.max(1, Math.round(s / 60)) + ' min';
  if (s < 86400) return 'hace ' + Math.round(s / 3600) + ' h';
  const d = Math.round(s / 86400);
  return d === 1 ? 'ayer' : 'hace ' + d + ' días';
}

export const primerNombre = (n: string) => n.split(' ')[0];
