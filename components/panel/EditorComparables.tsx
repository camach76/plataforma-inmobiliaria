'use client';
import { useState, useTransition } from 'react';
import { recalcularEstudio, regenerarEstudio } from '@/lib/estudio/acciones';
import type { Comparable } from '@/lib/estudio/tipos';
import { useToast } from './Toast';

const n = (x: number, d = 0) => x.toLocaleString('en-US', { maximumFractionDigits: d });

/** Lista de comparables con casilla: se quitan los malos y se recalcula sin gastar búsquedas. */
export function EditorComparables({ id, moneda, comparables }: { id: string; moneda: string; comparables: Comparable[] }) {
  const [fuera, setFuera] = useState<Set<number>>(() => new Set(comparables.flatMap((c, k) => (c.excluido ? [k] : []))));
  const [toast, aviso] = useToast();
  const [pendiente, iniciar] = useTransition();
  const alternar = (k: number) => setFuera((s) => { const x = new Set(s); if (x.has(k)) x.delete(k); else x.add(k); return x; });

  return (
    <>
      <div className="toolbar">
        <button className="btn" disabled={pendiente} onClick={() => iniciar(async () => {
          const r = await recalcularEstudio(id, [...fuera]);
          aviso(r.ok ? 'Estudio recalculado y PDF nuevo listo' : r.error);
        })}>{pendiente ? 'Trabajando…' : 'Recalcular y regenerar PDF'}</button>
        <button className="btn ghost" disabled={pendiente} onClick={() => iniciar(async () => {
          const r = await regenerarEstudio(id);
          aviso(r.ok ? 'Se buscó de nuevo y se regeneró el estudio' : r.error);
        })}>Buscar de nuevo (usa búsquedas web)</button>
        <span className="muted" style={{ fontSize: 13 }}>{comparables.length - fuera.size} de {comparables.length} comparables incluidos</span>
      </div>
      <div className="cz-scroll">
        <table className="data">
          <thead><tr><th>Incluir</th><th>Fuente</th><th>Tipo · zona</th><th>m²</th><th>Dorm.</th><th>Precio</th><th>Precio/m²</th><th>Días</th></tr></thead>
          <tbody>
            {comparables.map((c, k) => (
              <tr key={k} style={fuera.has(k) ? { opacity: 0.45 } : undefined}>
                <td><input type="checkbox" aria-label={`Incluir comparable ${k + 1}`} checked={!fuera.has(k)} onChange={() => alternar(k)} /></td>
                <td>{c.url ? <a href={c.url} target="_blank" rel="noopener noreferrer">{c.portal}</a> : c.portal}</td>
                <td>{c.tipo} · {c.zona}</td>
                <td>{n(c.m2)}</td>
                <td>{c.dormitorios ?? '—'}</td>
                <td>{moneda} {n(c.precio)}</td>
                <td>{moneda} {n(c.precioM2)}</td>
                <td>{c.dias ?? 'N/D'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!comparables.length && <div className="empty"><h3>Sin comparables</h3>Use «Buscar de nuevo» o revise las fuentes del Radar.</div>}
      {toast}
    </>
  );
}
