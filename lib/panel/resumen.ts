import { titulo } from '@/lib/panel/texto';
import {
  COMISION, type FilaHistorial, type PanelComprador, type PanelPropiedad, type PanelSintonia,
  compradorActivo, propiedadActiva,
} from '@/lib/panel/tipos';

const DESFASE_GT_MS = -6 * 3600 * 1000; // Guatemala es UTC-6 todo el año

/** Lunes (a las 00:00 hora de Guatemala) de la semana de una fecha, como milisegundos "corridos" a hora local. */
function lunesLocal(ms: number): number {
  const d = new Date(ms + DESFASE_GT_MS);
  const dia = (d.getUTCDay() + 6) % 7; // lunes = 0
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - dia);
}

export type Evento = { t: string; clase: 'in' | 'out' | 'buy'; icono: string; texto: string; negrita: string; resto: string };

/** Si trae montoQ, el navegador lo muestra en la moneda elegida (valor queda como texto en quetzales). */
export type Kpi = { titulo: string; valor: string | number; detalle: string; montoQ?: number; conEquivalente?: boolean };

export type Resumen = {
  kpis: Kpi[];
  semanas: { etiquetas: string[]; entradas: number[]; salidas: number[] };
  zonas: { zona: string; propiedades: number; compradores: number }[];
  hueco: { zona: string; diferencia: number } | null;
  actividad: Evento[];
  sinFotos: PanelPropiedad[];
};

export function corto(q: number | null): string {
  if (q == null) return '—';
  if (q >= 1e6) return 'Q ' + (q / 1e6).toFixed(q >= 1e8 ? 0 : 1) + ' M';
  if (q >= 1e3) return 'Q ' + Math.round(q / 1e3) + ' mil';
  return 'Q ' + Math.round(q).toLocaleString('en-US');
}

type Entrada = {
  propiedades: PanelPropiedad[];
  compradores: PanelComprador[];
  sintonias: PanelSintonia[];
  historial: FilaHistorial[];
  tipoCambio: number;
  ahora?: number;
};

export function calcularResumen(d: Entrada): Resumen {
  const ahora = d.ahora ?? Date.now();
  const act = d.propiedades.filter(propiedadActiva);
  const venta = act.filter((p) => p.operacion !== 'Rentar');
  const valor = venta.reduce((s, p) => s + (p.precioQ || 0), 0);
  const compA = d.compradores.filter(compradorActivo);
  const demanda = compA.filter((c) => c.operacion !== 'Rentar').reduce((s, c) => s + (c.presupuestoMaxQ || 0), 0);
  const altas = d.sintonias.filter((s) => s.tipo === 'Sintonía' && s.score >= 75);

  const kpis: Kpi[] = [
    { titulo: 'Propiedades activas', valor: act.length,
      detalle: `${act.filter((p) => p.estado === 'Publicada').length} publicadas · ${act.filter((p) => p.estado === 'Esperando fotos').length} sin fotos` },
    { titulo: 'Valor del inventario', valor: corto(valor), montoQ: valor, conEquivalente: true,
      detalle: `${venta.length} en venta` },
    { titulo: 'Comisión potencial', valor: corto(valor * COMISION), montoQ: valor * COMISION, detalle: `${Math.round(COMISION * 100)}% sobre el inventario en venta` },
    { titulo: 'Compradores activos', valor: compA.length, detalle: `${compA.filter((c) => c.estado === 'En negociación').length} en negociación` },
    { titulo: 'Demanda registrada', valor: corto(demanda), montoQ: demanda, detalle: 'Suma de presupuestos máximos de compra' },
    { titulo: 'Sintonías altas', valor: altas.length, detalle: `${d.sintonias.length - altas.length} casi sintonías por revisar` },
  ];

  // Entradas y salidas por semana (12 semanas, de lunes a domingo)
  const inicio = lunesLocal(ahora);
  const semanasMs = Array.from({ length: 12 }, (_, i) => inicio - 7 * 86400000 * (11 - i));
  const indice = (iso: string | null): number => {
    if (!iso) return -1;
    const t = lunesLocal(new Date(iso).getTime());
    return semanasMs.indexOf(t);
  };
  const entradas = semanasMs.map(() => 0);
  const salidas = semanasMs.map(() => 0);
  for (const p of d.propiedades) { const i = indice(p.fecha); if (i >= 0) entradas[i]++; }
  for (const c of d.compradores) { const i = indice(c.fecha); if (i >= 0) entradas[i]++; }
  for (const h of d.historial) {
    const sale = (h.tipo === 'propiedad' && ['Vendida', 'Rentada', 'Retirada'].includes(h.estado_nuevo)) ||
      (h.tipo === 'comprador' && ['Compró / rentó', 'Inactivo'].includes(h.estado_nuevo));
    if (!sale) continue;
    const i = indice(h.creado);
    if (i >= 0) salidas[i]++;
  }
  const etiquetas = semanasMs.map((ms) =>
    new Date(ms).toLocaleDateString('es-GT', { day: 'numeric', month: 'short', timeZone: 'UTC' }));

  // Oferta y demanda por zona
  const mapa: Record<string, [number, number]> = {};
  act.forEach((p) => { (mapa[p.zona] ??= [0, 0])[0]++; });
  compA.forEach((c) => c.zonas.forEach((z) => { (mapa[z] ??= [0, 0])[1]++; }));
  const zonas = Object.keys(mapa)
    .sort((a, b) => mapa[b][0] + mapa[b][1] - (mapa[a][0] + mapa[a][1]))
    .slice(0, 8)
    .map((zona) => ({ zona, propiedades: mapa[zona][0], compradores: mapa[zona][1] }));
  const hueco = zonas.map((z) => ({ zona: z.zona, diferencia: z.compradores - z.propiedades })).sort((a, b) => b.diferencia - a.diferencia)[0] ?? null;

  // Actividad reciente
  const props = new Map(d.propiedades.map((p) => [p.id, p]));
  const comps = new Map(d.compradores.map((c) => [c.id, c]));
  const ev: Evento[] = [];
  for (const p of d.propiedades) {
    ev.push({ t: p.fecha, clase: 'in', icono: '＋', texto: '', negrita: p.propietario, resto: ` registró ${p.tipo.toLowerCase()} en ${p.zona}` });
  }
  for (const c of d.compradores) {
    ev.push({ t: c.fecha, clase: 'buy', icono: '◎', texto: '', negrita: c.nombre, resto: ` quiere ${c.busca.charAt(0).toLowerCase() + c.busca.slice(1)}` });
  }
  for (const h of d.historial) {
    if (h.estado_anterior == null) continue; // el alta ya sale arriba
    if (h.tipo === 'propiedad') {
      const p = props.get(h.ref_id);
      if (p) ev.push({ t: h.creado, clase: 'out', icono: '→', texto: '', negrita: '', resto: `${titulo(p)} en ${p.zona} pasó a ${h.estado_nuevo.toLowerCase()}` });
    } else if (h.tipo === 'comprador') {
      const c = comps.get(h.ref_id);
      if (c) ev.push({ t: h.creado, clase: 'out', icono: '→', texto: '', negrita: '', resto: `${c.nombre}: ${h.estado_nuevo.toLowerCase()}` });
    }
  }
  const actividad = ev.filter((e) => e.t).sort((a, b) => (a.t < b.t ? 1 : -1)).slice(0, 9);

  return { kpis, semanas: { etiquetas, entradas, salidas }, zonas, hueco, actividad, sinFotos: act.filter((p) => p.estado === 'Esperando fotos' && p.fotos.length === 0) };
}
