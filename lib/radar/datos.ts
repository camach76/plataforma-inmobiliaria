import 'server-only';
import { cache } from 'react';
import { simbolo } from '@/lib/sintonia';
import { supabaseServidor } from '@/lib/supabase/servidor';
import { esUrlReal, telefonoDeContacto } from '@/lib/radar/anuncios';
import { COSTO_POR_BUSQUEDA_USD, maxBusquedasPorComprador, maxCompradoresPorDia } from '@/lib/radar/config';
import { inicioDiaGT } from '@/lib/radar/correr';
import type { DatosRadar } from '@/lib/radar/tipos';

const DESFASE_GT_MS = -6 * 3600 * 1000;

async function cargar(): Promise<DatosRadar> {
  const db = supabaseServidor();
  const ahoraGT = new Date(Date.now() + DESFASE_GT_MS);
  const inicioMes = new Date(Date.UTC(ahoraGT.getUTCFullYear(), ahoraGT.getUTCMonth(), 1) - DESFASE_GT_MS).toISOString();
  const [ex, si, co, fu, mes] = await Promise.all([
    db.from('propiedades_externas').select('*').order('creado', { ascending: false }).limit(500),
    db.from('sintonias_externas').select('comprador_id, externa_id, score, tipo, explicacion').order('score', { ascending: false }).limit(2000),
    db.from('busquedas_radar').select('*').order('creado', { ascending: false }).limit(60),
    db.from('fuentes_radar').select('*').order('id', { ascending: true }),
    db.from('busquedas_radar').select('comprador_id, busquedas, creado').gte('creado', inicioMes),
  ]);
  for (const r of [ex, si, co, fu, mes]) if (r.error) throw new Error('No se pudo leer el Radar: ' + r.error.message);

  const filasMes = mes.data ?? [];
  const busquedasMes = filasMes.reduce((s, f) => s + (f.busquedas ?? 0), 0);
  const hoy = inicioDiaGT();
  const compradoresHoy = new Set(filasMes.filter((f) => f.creado >= hoy && f.comprador_id).map((f) => f.comprador_id)).size;

  return {
    externas: (ex.data ?? []).map((e) => ({
      id: e.id, creado: e.creado, ultimaVista: e.ultima_vista, fuente: e.fuente, url: e.url, urlReal: esUrlReal(e.url),
      titulo: e.titulo ?? '', contacto: e.contacto, telefono: telefonoDeContacto(e.contacto), resumen: e.resumen, estado: e.estado,
      precio: e.precio, moneda: simbolo(e.moneda), zona: e.zona ?? '',
    })),
    sintonias: (si.data ?? []).map((s) => ({ compradorId: s.comprador_id, externaId: s.externa_id, score: s.score, tipo: s.tipo === 'Sintonía' ? 'Sintonía' : 'Casi', explicacion: s.explicacion ?? '' })),
    corridas: (co.data ?? []).map((c) => ({ id: c.id, creado: c.creado, compradorId: c.comprador_id, origen: c.origen, estado: c.estado, busquedas: c.busquedas, encontrados: c.encontrados, enSintonia: c.en_sintonia, error: c.error })),
    fuentes: (fu.data ?? []).map((f) => ({ id: f.id, nombre: f.nombre, dominio: f.dominio, activo: f.activo, notas: f.notas })),
    uso: {
      busquedasMes, costoEstimadoUsd: busquedasMes * COSTO_POR_BUSQUEDA_USD, corridasMes: filasMes.length,
      mesNombre: ahoraGT.toLocaleDateString('es-GT', { month: 'long', year: 'numeric', timeZone: 'UTC' }),
      limiteBusquedasPorComprador: maxBusquedasPorComprador(), limiteCompradoresPorDia: maxCompradoresPorDia(), compradoresHoy,
    },
  };
}

/** Una sola lectura por petición. Solo llamar después de requerirEquipo(). */
export const datosRadar = cache(cargar);
