'use server';

import { cookies, headers } from 'next/headers';
import { z } from 'zod';
import { COOKIE_EVENTOS, COOKIE_EVENTOS_VIEJA, TIPOS_DESDE_NAVEGADOR, anotarEvento, esBot, yaRegistrado, type TipoEvento } from '@/lib/cuenta/eventos-puro';
import { usuarioActual } from '@/lib/cuenta/sesion';
import { miembroActual } from '@/lib/panel/auth';
import { esPublicable } from '@/lib/propiedades-publica';
import { supabaseServidor } from '@/lib/supabase/servidor';

const esquema = z.object({ id: z.string().regex(/^[A-Za-z0-9]{3,20}$/), tipo: z.enum(TIPOS_DESDE_NAVEGADOR) });

/**
 * Anota una visita o un clic en una propiedad PÚBLICA. No devuelve nada (el navegador no necesita saber).
 * No cuenta: robots, el equipo con sesión, el propio dueño, ni al mismo visitante dos veces el mismo día (vistas) u hora (clics).
 */
export async function registrarEvento(id: unknown, tipo: unknown): Promise<void> {
  const v = esquema.safeParse({ id, tipo });
  if (!v.success) return;
  try {
    const h = await headers();
    if (esBot(h.get('user-agent'))) return;
    if (await miembroActual()) return;

    const jar = await cookies();
    const ahora = Date.now();
    const previa = jar.get(COOKIE_EVENTOS)?.value ?? jar.get(COOKIE_EVENTOS_VIEJA)?.value;
    if (yaRegistrado(previa, v.data.tipo as TipoEvento, v.data.id, ahora)) return;

    const db = supabaseServidor();
    const { data: p } = await db.from('propiedades').select('id, estado, privado, visibilidad, propietario_id').eq('id', v.data.id).maybeSingle();
    if (!p || !esPublicable(p)) return;
    const yo = await usuarioActual();
    if (yo && p.propietario_id === yo.id) return; // el dueño mirando su propia ficha no es una visita

    const { error } = await db.from('eventos_propiedad').insert({ propiedad_id: p.id, tipo: v.data.tipo });
    if (error) throw error;
    jar.set(COOKIE_EVENTOS, anotarEvento(previa, v.data.tipo as TipoEvento, v.data.id, ahora), {
      path: '/', maxAge: 60 * 60 * 24 * 2, sameSite: 'lax', httpOnly: true, secure: process.env.NODE_ENV === 'production',
    });
  } catch (e) {
    console.error('registrarEvento', e); // nunca debe estorbar a quien navega
  }
}
