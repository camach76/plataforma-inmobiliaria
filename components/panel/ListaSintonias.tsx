'use client';
import { useState } from 'react';
import { enlaceWhatsApp } from '@/lib/formato';
import { precioTxt, primerNombre, titulo } from '@/lib/panel/texto';
import type { PanelComprador, PanelPropiedad, PanelSintonia } from '@/lib/panel/tipos';
import { Anillo } from '../Anillo';
import { PrecioPropiedad } from '../Moneda';
import { Foto } from '../Foto';

const FILTROS = [['Sintonía', 'Sintonía alta (75+)'], ['Casi', 'Casi sintonía'], ['Todas', 'Todas']] as const;
type Props = { sintonias: PanelSintonia[]; compradores: PanelComprador[]; propiedades: PanelPropiedad[]; origen: string };

export function ListaSintonias({ sintonias, compradores, propiedades, origen }: Props) {
  const [f, setF] = useState<(typeof FILTROS)[number][0]>('Sintonía');
  const comp = new Map(compradores.map((c) => [c.id, c]));
  const props = new Map(propiedades.map((p) => [p.id, p]));
  const lista = sintonias.filter((s) => (f === 'Todas' ? true : f === 'Sintonía' ? s.tipo === 'Sintonía' && s.score >= 75 : s.tipo === 'Casi' || s.score < 75));

  return (
    <>
      <div className="toolbar">
        <div className="seg">{FILTROS.map(([k, t]) => <button key={k} className={k === f ? 'on' : ''} onClick={() => setF(k)}>{t}</button>)}</div>
        <span className="muted" style={{ fontSize: 13 }}>Casi sintonía: falla un solo criterio por poco (un parqueo menos, precio hasta 20% arriba). Vale una llamada.</span>
      </div>
      {lista.length ? (
        <div className="pairs">
          {lista.map((s) => {
            const c = comp.get(s.compradorId), p = props.get(s.propiedadId);
            if (!c || !p) return null;
            const link = p.estado === 'Publicada' && !p.privado ? `${origen}/propiedad/${p.id}` : '';
            const msg = `Hola ${primerNombre(c.nombre)}, encontramos una propiedad con alta Sintonía con lo que busca: ${titulo(p)} en ${p.zona}, ${precioTxt(p)}.${link ? ' ' + link : ''}`;
            return (
              <div className="pair" key={s.compradorId + s.propiedadId} style={{ gridTemplateColumns: '64px 56px 1fr auto' }}>
                <Anillo score={s.score} size={56} />
                <div className="th-img" style={{ width: 56, height: 56 }}><Foto id={p.id} url={p.fotos[0]} alt={titulo(p)} /></div>
                <div>
                  <div className="t">{c.nombre} <span className="muted">→</span> {titulo(p)}, {p.zona} · <PrecioPropiedad moneda={p.moneda} precio={p.precio} operacion={p.operacion} pequeno />{s.tipo === 'Casi' && <> <span className="status st-esp">casi</span></>}</div>
                  <div className="x">{s.explicacion}</div>
                </div>
                <a className="btn ghost sm" target="_blank" rel="noopener noreferrer" href={enlaceWhatsApp(msg, c.telefono)}>Enviar</a>
              </div>
            );
          })}
        </div>
      ) : <div className="empty"><h3>Sin resultados</h3>Cuando haya compradores y propiedades compatibles aparecerán aquí.</div>}
    </>
  );
}
