import { NextResponse, type NextRequest } from 'next/server';
import { procesarPendientes } from '@/lib/estudio/motor';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

/** Cron diario de Vercel: termina los estudios que quedaron pendientes o atascados. Protegido con CRON_SECRET. */
export async function GET(request: NextRequest) {
  const secreto = process.env.CRON_SECRET;
  if (!secreto || request.headers.get('authorization') !== `Bearer ${secreto}`) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  const n = await procesarPendientes(3);
  return NextResponse.json({ procesados: n });
}
