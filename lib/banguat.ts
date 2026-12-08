// Lectura del servicio web del Banguat y decisión de qué tipo de cambio usar. Código puro (se prueba sin internet).
import type { TipoCambio } from '@/lib/moneda';

export const URL_BANGUAT = 'https://www.banguat.gob.gt/variables/ws/TipoCambio.asmx';
export const ACCION_BANGUAT = 'http://www.banguat.gob.gt/variables/ws/TipoCambioDia';
export const SOBRE_BANGUAT =
  '<?xml version="1.0" encoding="utf-8"?><soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/"><soap:Body>' +
  '<TipoCambioDia xmlns="http://www.banguat.gob.gt/variables/ws/" /></soap:Body></soap:Envelope>';

export const HORAS_ENTRE_CONSULTAS = 12;

/** Lee <VarDolar><fecha>dd/MM/aaaa</fecha><referencia>7.6518</referencia></VarDolar>. Devuelve null si no es válido. */
export function leerTipoCambioDia(xml: string): { fecha: string; referencia: number } | null {
  const bloque = /<VarDolar>([\s\S]*?)<\/VarDolar>/.exec(xml)?.[1];
  if (!bloque) return null;
  const f = /<fecha>\s*(\d{1,2})\/(\d{1,2})\/(\d{4})\s*<\/fecha>/.exec(bloque);
  const r = /<referencia>\s*([\d.,]+)\s*<\/referencia>/.exec(bloque);
  if (!f || !r) return null;
  const referencia = Number(r[1].replace(',', '.'));
  if (!Number.isFinite(referencia) || referencia < 3 || referencia > 20) return null; // fuera de lo razonable
  const fecha = `${f[3]}-${f[2].padStart(2, '0')}-${f[1].padStart(2, '0')}`;
  return { fecha, referencia };
}

export type Guardado = { fecha: string; referencia: number; creado: string };

/**
 * Regla: lo guardado vale 12 horas. Si ya pasó ese tiempo se pregunta al Banguat; si no responde se usa
 * lo último guardado y, si no hay nada, el valor de respaldo (TIPO_CAMBIO de .env.local).
 */
export async function resolverTipoCambio(d: {
  ultimo: () => Promise<Guardado | null>;
  consultar: () => Promise<{ fecha: string; referencia: number } | null>;
  guardar: (x: { fecha: string; referencia: number }) => Promise<void>;
  respaldo: number;
  ahora: number;
}): Promise<TipoCambio> {
  let ultimo: Guardado | null = null;
  try { ultimo = await d.ultimo(); } catch { /* sin base: se sigue */ }
  const deGuardado = (g: Guardado): TipoCambio => ({ valor: Number(g.referencia), fecha: g.fecha, origen: 'guardado' });

  if (ultimo && d.ahora - new Date(ultimo.creado).getTime() < HORAS_ENTRE_CONSULTAS * 3600e3) return deGuardado(ultimo);

  let nuevo: { fecha: string; referencia: number } | null = null;
  try { nuevo = await d.consultar(); } catch { /* el Banguat no respondió */ }
  if (nuevo) {
    try { await d.guardar(nuevo); } catch { /* no se pudo guardar; igual se usa */ }
    return { valor: nuevo.referencia, fecha: nuevo.fecha, origen: 'banguat' };
  }
  if (ultimo) return deGuardado(ultimo);
  return { valor: d.respaldo, fecha: new Date(d.ahora).toISOString().slice(0, 10), origen: 'configuracion' };
}
