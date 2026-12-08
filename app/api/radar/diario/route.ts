import { timingSafeEqual } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { corridaDiaria } from '@/lib/radar/correr';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

function autorizado(req: NextRequest): boolean {
  const secreto = process.env.CRON_SECRET;
  if (!secreto || secreto.length < 16) return false; // sin secreto bien puesto, nadie entra
  const dado = req.headers.get('authorization') ?? '';
  const esperado = `Bearer ${secreto}`;
  const a = Buffer.from(dado);
  const b = Buffer.from(esperado);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Vercel Cron llama aquí una vez al día con "Authorization: Bearer <CRON_SECRET>". */
export async function GET(req: NextRequest) {
  if (!autorizado(req)) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  const r = await corridaDiaria(270_000);
  return NextResponse.json({ ok: true, ...r });
}
