// Código puro: qué cuenta como visita real, cómo no contar dos veces al mismo visitante y cómo se resumen los eventos.

export const TIPOS_EVENTO = ['vista', 'whatsapp', 'agendar', 'precalificacion', 'cotizacion'] as const;
export type TipoEvento = (typeof TIPOS_EVENTO)[number];
/** Los que puede mandar el navegador. La precalificación la anota el servidor al guardar la solicitud. */
export const TIPOS_DESDE_NAVEGADOR = ['vista', 'whatsapp', 'agendar', 'cotizacion'] as const;

export const COOKIE_EVENTOS = 'inmobo_ev';
export const COOKIE_EVENTOS_VIEJA = 'atrio_ev'; // nombre de antes del cambio de marca
const MAX_ENTRADAS = 40;
const UTC_GT = -6 * 3600e3; // Guatemala no cambia de hora

const RE_BOT = /bot|crawl|spider|slurp|scrap|facebookexternalhit|facebot|whatsapp|telegram|discord|slack|preview|headless|lighthouse|pagespeed|gtmetrix|curl|wget|python|axios|node-fetch|undici|go-http|java\/|okhttp|libwww|monitor|uptime|pingdom|bingpreview|embedly|vercel|phantom|selenium|puppeteer|playwright/i;

/** Un navegador de verdad siempre dice quién es; sin nombre o con nombre de robot no cuenta. */
export function esBot(userAgent: string | null | undefined): boolean {
  const ua = (userAgent ?? '').trim();
  if (ua.length < 12) return true;
  return RE_BOT.test(ua);
}

/** Vistas y cotizaciones: una por visitante por día. Clics: una por visitante por hora. */
export function cuboDe(tipo: TipoEvento, ahora: number): string {
  const d = new Date(ahora + UTC_GT);
  const pad = (n: number) => String(n).padStart(2, '0');
  const dia = `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}`;
  return tipo === 'vista' || tipo === 'cotizacion' ? dia : `${dia}${pad(d.getUTCHours())}`;
}

const entrada = (tipo: TipoEvento, id: string, ahora: number) => `${tipo}.${id}.${cuboDe(tipo, ahora)}`;

export function yaRegistrado(cookie: string | null | undefined, tipo: TipoEvento, id: string, ahora: number): boolean {
  return !!cookie && cookie.split('|').includes(entrada(tipo, id, ahora));
}

/** Devuelve el nuevo valor de la cookie con el evento anotado (se guardan solo los últimos). */
export function anotarEvento(cookie: string | null | undefined, tipo: TipoEvento, id: string, ahora: number): string {
  const previas = (cookie ?? '').split('|').filter(Boolean);
  return [...previas, entrada(tipo, id, ahora)].slice(-MAX_ENTRADAS).join('|');
}

/* ------------------------------------------------------------------ */
/* Resumen para el panel del propietario                               */
/* ------------------------------------------------------------------ */
export type Conteos = Record<TipoEvento, number>;
export type EventoFila = { propiedad_id: string; tipo: string; fecha: string };
export type ResumenEventos = { total: Conteos; ultimos30: Conteos; vistasPorSemana: number[] };

const vacio = (): Conteos => ({ vista: 0, whatsapp: 0, agendar: 0, precalificacion: 0, cotizacion: 0 });
const DIA = 24 * 3600e3;
export const SEMANAS_GRAFICO = 8;

/**
 * Cuenta eventos por propiedad. Solo cuenta los de `idsPermitidos` (las propiedades de la cuenta):
 * un evento de otra propiedad nunca suma, aunque llegue en la lista.
 * `vistasPorSemana` va de la semana más vieja a la más reciente (la última = los últimos 7 días).
 */
export function resumirEventos(eventos: EventoFila[], idsPermitidos: string[], ahora: number, semanas = SEMANAS_GRAFICO): Record<string, ResumenEventos> {
  const salida: Record<string, ResumenEventos> = {};
  for (const id of idsPermitidos) salida[id] = { total: vacio(), ultimos30: vacio(), vistasPorSemana: Array<number>(semanas).fill(0) };
  for (const e of eventos) {
    const r = salida[e.propiedad_id];
    if (!r || !(TIPOS_EVENTO as readonly string[]).includes(e.tipo)) continue;
    const t = e.tipo as TipoEvento;
    const ms = new Date(e.fecha).getTime();
    if (!Number.isFinite(ms) || ms > ahora) continue;
    r.total[t]++;
    const dias = (ahora - ms) / DIA;
    if (dias < 30) r.ultimos30[t]++;
    if (t === 'vista') {
      const atras = Math.floor(dias / 7);
      if (atras < semanas) r.vistasPorSemana[semanas - 1 - atras]++;
    }
  }
  return salida;
}

/* ------------------------------------------------------------------ */
/* Estado de una propiedad, como lo ve su dueño                        */
/* ------------------------------------------------------------------ */
export function estadoParaDueno(p: { estado: string; visibilidad?: string | null }): string {
  if (['Vendida', 'Rentada', 'Retirada', 'Pausada'].includes(p.estado)) return p.estado;
  if (p.visibilidad === 'exclusiva') return 'Exclusiva en proceso';
  if (p.estado === 'Esperando fotos') return 'Pendiente de fotos';
  return p.estado === 'Publicada' ? 'Publicada' : p.estado;
}
