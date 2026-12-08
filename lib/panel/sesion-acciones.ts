'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { supabaseServidor } from '@/lib/supabase/servidor';
import { supabaseSesion } from '@/lib/supabase/sesion';

const credenciales = z.object({ correo: z.string().trim().max(200).pipe(z.email()), clave: z.string().min(1).max(200) });

export async function entrar(entrada: unknown): Promise<{ error: string }> {
  const v = credenciales.safeParse(entrada);
  if (!v.success) return { error: 'Escriba su correo y su contraseña.' };
  const supabase = await supabaseSesion();
  const { data, error } = await supabase.auth.signInWithPassword({ email: v.data.correo, password: v.data.clave });
  if (error || !data.user) return { error: 'Correo o contraseña incorrectos.' };

  // Solo entra quien exista en la tabla "equipo"
  const { data: fila } = await supabaseServidor().from('equipo').select('user_id').eq('user_id', data.user.id).maybeSingle();
  if (!fila) {
    await supabase.auth.signOut();
    return { error: 'Su usuario todavía no tiene acceso al panel. Pida que lo agreguen al equipo.' };
  }
  redirect('/panel');
}

export async function salir(): Promise<void> {
  const supabase = await supabaseSesion();
  await supabase.auth.signOut();
  redirect('/login');
}
