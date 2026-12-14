import { NextResponse } from 'next/server';
import { enlacePdf } from '@/lib/estudio/motor';
import { miembroActual } from '@/lib/panel/auth';

export const dynamic = 'force-dynamic';

/** Abre el PDF de un estudio con un enlace temporal. Solo el equipo. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await miembroActual())) return NextResponse.redirect(new URL('/login', request.url));
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) return new NextResponse('No encontrado', { status: 404 });
  const url = await enlacePdf(id, 300);
  return url ? NextResponse.redirect(url) : new NextResponse('Este estudio todavía no tiene PDF.', { status: 404 });
}
