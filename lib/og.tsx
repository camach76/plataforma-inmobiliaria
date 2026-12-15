import 'server-only';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

export const OG_TAMANO = { width: 1200, height: 630 };

/** Un logo de public/brand como dato embebido, para dibujarlo dentro de la imagen para compartir. */
export async function logoDato(nombre: 'inmobo-logo-horizontal-oscuro.svg' | 'inmobo-logo-modo-oscuro.svg'): Promise<string> {
  const svg = await readFile(path.join(process.cwd(), 'public', 'brand', nombre));
  return `data:image/svg+xml;base64,${svg.toString('base64')}`;
}

export const OG = { jade: '#0F3D3E', champan: '#C59B6D', marfil: '#F7F5F0' };

/** La foto de la portada como dato embebido (JPG: next/og no lee WebP). */
export async function fotoPortadaDato(): Promise<string> {
  const jpg = await readFile(path.join(process.cwd(), 'public', 'portada', 'portada-volcanes.jpg'));
  return `data:image/jpeg;base64,${jpg.toString('base64')}`;
}
