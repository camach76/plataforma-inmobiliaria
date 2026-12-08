import 'server-only';
import { ACCION_BANGUAT, SOBRE_BANGUAT, URL_BANGUAT, leerTipoCambioDia, resolverTipoCambio } from '@/lib/banguat';
import type { TipoCambio } from '@/lib/moneda';
import { supabaseServidor } from '@/lib/supabase/servidor';

const MINUTOS_MEMORIA = 10;
let memoria: { tc: TipoCambio; hasta: number } | null = null;

async function consultarBanguat() {
  const r = await fetch(URL_BANGUAT, {
    method: 'POST',
    headers: { 'Content-Type': 'text/xml; charset=utf-8', SOAPAction: `"${ACCION_BANGUAT}"` },
    body: SOBRE_BANGUAT,
    cache: 'no-store',
    signal: AbortSignal.timeout(8000),
  });
  if (!r.ok) throw new Error('Banguat respondió ' + r.status);
  return leerTipoCambioDia(await r.text());
}

/**
 * Tipo de cambio de referencia del día (quetzales por dólar).
 * Se consulta al Banguat como máximo una vez cada 12 horas y se guarda en la tabla tipo_cambio.
 */
export async function obtenerTipoCambio(): Promise<TipoCambio> {
  const ahora = Date.now();
  if (memoria && memoria.hasta > ahora) return memoria.tc;
  const db = supabaseServidor;
  const tc = await resolverTipoCambio({
    ahora,
    respaldo: Number(process.env.TIPO_CAMBIO) || 7.7,
    ultimo: async () => {
      const { data } = await db().from('tipo_cambio').select('fecha, referencia, creado').order('creado', { ascending: false }).limit(1).maybeSingle();
      return data ? { fecha: String(data.fecha), referencia: Number(data.referencia), creado: String(data.creado) } : null;
    },
    consultar: consultarBanguat,
    guardar: async (x) => {
      await db().from('tipo_cambio').upsert({ fecha: x.fecha, referencia: x.referencia, fuente: 'Banguat', creado: new Date().toISOString() }, { onConflict: 'fecha' });
    },
  });
  // Si salió de lo guardado o del respaldo, no se vuelve a insistir al Banguat en cada visita.
  memoria = { tc, hasta: ahora + MINUTOS_MEMORIA * 60e3 };
  return tc;
}
