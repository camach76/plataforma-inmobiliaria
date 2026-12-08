'use server';

import { after } from 'next/server';
import { iniciarEstudio } from '@/lib/inversion/mercado';

/**
 * Pide el estudio de renta de una propiedad (lo hace en segundo plano). Se puede llamar muchas veces:
 * el servidor solo hace uno cada 7 días y uno a la vez por propiedad.
 */
export async function pedirEstudioRenta(id: unknown): Promise<void> {
  if (typeof id !== 'string' || !/^[A-Za-z0-9]{3,20}$/.test(id)) return;
  after(() => iniciarEstudio(id));
}
