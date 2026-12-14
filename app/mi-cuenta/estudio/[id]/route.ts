import { NextResponse } from 'next/server';
import { usuarioActual } from '@/lib/cuenta/sesion';
import { enlacePdf } from '@/lib/estudio/motor';
import { supabaseServidor } from '@/lib/supabase/servidor';

export const dynamic = 'force-dynamic';

/** El propietario descarga el PDF de SU propiedad: debe tener sesión, ser el dueño y el estudio debe estar listo. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const yo = await usuarioActual();
  if (!yo) return NextResponse.redirect(new URL('/mi-cuenta', request.url));
  const { id } = await params; // id de la PROPIEDAD
  if (!/^[A-Za-z0-9]{3,20}$/.test(id)) return new NextResponse('No encontrado', { status: 404 });
  const db = supabaseServidor();
  const { data: p } = await db.from('propiedades').select('id').eq('id', id).eq('propietario_id', yo.id).maybeSingle();
  if (!p) return new NextResponse('No encontrado', { status: 404 });
  const { data: e } = await db.from('estudios_mercado').select('id').eq('propiedad_id', id).in('estado', ['listo', 'enviado']).order('creado', { ascending: false }).limit(1).maybeSingle();
  if (!e) return new NextResponse('Su estudio todavía no está listo.', { status: 404 });
  const url = await enlacePdf(e.id as string, 120);
  return url ? NextResponse.redirect(url) : new NextResponse('No pudimos abrir el PDF.', { status: 404 });
}
