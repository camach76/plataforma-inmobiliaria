'use client';
import { Fragment, useState } from 'react';
import { enlaceWhatsApp } from '@/lib/formato';
import { cambiarEstadoComprador } from '@/lib/panel/acciones';
import { hace, precioTxt, primerNombre, titulo } from '@/lib/panel/texto';
import { ESTADOS_COMPRADOR, type PanelComprador, type PanelPropiedad, type PanelSintonia, compradorActivo } from '@/lib/panel/tipos';
import type { DatosRadar } from '@/lib/radar/tipos';
import { Anillo } from '../Anillo';
import { PrecioPropiedad } from '../Moneda';
import { BotonBuscar } from './BotonBuscar';
import { ItemRadar } from './ItemRadar';
import { SelectorEstado } from './SelectorEstado';
import { useToast } from './Toast';

const GRUPOS = ['Activos', 'Cerrados', 'Todos'] as const;
type Props = { compradores: PanelComprador[]; propiedades: PanelPropiedad[]; sintonias: PanelSintonia[]; origen: string; radar: DatosRadar };

export function TablaCompradores({ compradores, propiedades, sintonias, origen, radar }: Props) {
  const [grupo, setGrupo] = useState<(typeof GRUPOS)[number]>('Activos');
  const [q, setQ] = useState('');
  const [abiertos, setAbiertos] = useState<Record<string, boolean>>({});
  const [toast, aviso] = useToast();
  const props = new Map(propiedades.map((p) => [p.id, p]));
  const ext = new Map(radar.externas.map((e) => [e.id, e]));

  const lista = compradores.filter((c) => {
    if (grupo === 'Activos' && !compradorActivo(c)) return false;
    if (grupo === 'Cerrados' && compradorActivo(c)) return false;
    const t = q.trim().toLowerCase();
    if (t && !`${c.nombre} ${c.busca} ${c.zonas.join(' ')}`.toLowerCase().includes(t)) return false;
    return true;
  });

  return (
    <>
      <div className="toolbar">
        <div className="seg">{GRUPOS.map((g) => <button key={g} className={g === grupo ? 'on' : ''} onClick={() => setGrupo(g)}>{g}</button>)}</div>
        <input placeholder="Buscar por nombre o zona…" value={q} onChange={(e) => setQ(e.target.value)} />
        <span className="muted" style={{ marginLeft: 'auto', fontSize: 13 }}>{lista.length} compradores</span>
      </div>
      <table className="data">
        <thead><tr><th>Comprador</th><th>Busca</th><th className="hide-m">Plazo</th><th className="hide-m">Pago</th><th>Estado</th><th>Mejor Sintonía</th></tr></thead>
        <tbody>
          {lista.map((c) => {
            const mias = sintonias.filter((s) => s.compradorId === c.id);
            const top = mias[0];
            return (
              <Fragment key={c.id}>
                <tr className="row" onClick={(e) => { if ((e.target as HTMLElement).closest('select,button,a')) return; setAbiertos((a) => ({ ...a, [c.id]: !a[c.id] })); }}>
                  <td><b>{c.nombre}</b><div className="muted" style={{ fontSize: 12.5 }}>{c.telefono} · {hace(c.fecha)}</div></td>
                  <td style={{ maxWidth: 320 }}>{c.busca}<div className="muted" style={{ fontSize: 12.5 }}>{c.zonas.join(', ')}</div></td>
                  <td className="hide-m">{c.plazo}</td>
                  <td className="hide-m">{c.pago}</td>
                  <td><SelectorEstado actual={c.estado} opciones={ESTADOS_COMPRADOR} aviso={aviso} guardar={(e) => cambiarEstadoComprador(c.id, e)} /></td>
                  <td>{top
                    ? <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><Anillo score={top.score} size={42} /><span className="muted" style={{ fontSize: 12.5 }}>{mias.length} opci{mias.length > 1 ? 'ones' : 'ón'}</span></div>
                    : <span className="muted">Sin opciones aún</span>}</td>
                </tr>
                {abiertos[c.id] && (
                  <tr className="det"><td colSpan={6}><div style={{ padding: '6px 0' }}>
                    {c.estiloVida && <p className="quote" style={{ fontSize: 18, margin: '0 0 14px' }}>“{c.estiloVida}”</p>}
                    <div className="muted" style={{ fontSize: 13, marginBottom: 10 }}>{c.correo}</div>
                    {mias.length ? (
                      <div className="pairs">
                        {mias.map((s) => {
                          const p = props.get(s.propiedadId);
                          if (!p) return null;
                          const link = p.estado === 'Publicada' && !p.privado ? `${origen}/propiedad/${p.id}` : '';
                          const msg = `Hola ${primerNombre(c.nombre)}, encontramos una propiedad con alta Sintonía con lo que busca: ${titulo(p)} en ${p.zona}, ${precioTxt(p)}.${link ? ' ' + link : ''}`;
                          return (
                            <div className="pair" key={s.propiedadId}>
                              <Anillo score={s.score} size={46} />
                              <div><div className="t">{titulo(p)} · {p.zona} · <PrecioPropiedad moneda={p.moneda} precio={p.precio} operacion={p.operacion} pequeno />{s.tipo === 'Casi' && <> <span className="status st-esp">casi</span></>}</div><div className="x">{s.explicacion}</div></div>
                              <a className="btn ghost sm" target="_blank" rel="noopener noreferrer" href={enlaceWhatsApp(msg, c.telefono)}>Enviar por WhatsApp</a>
                            </div>
                          );
                        })}
                      </div>
                    ) : <div className="muted">Todavía no hay propiedades con sintonía. Cuando entre una, aparecerá aquí.</div>}
                    <RadarDeComprador c={c} sintonias={radar.sintonias} ext={ext} aviso={aviso} />
                  </div></td></tr>
                )}
              </Fragment>
            );
          })}
        </tbody>
      </table>
      {!lista.length && <div className="empty"><h3>Sin compradores</h3>No hay compradores con ese filtro.</div>}
      {toast}
    </>
  );
}

function RadarDeComprador({ c, sintonias, ext, aviso }: { c: PanelComprador; sintonias: DatosRadar['sintonias']; ext: Map<string, DatosRadar['externas'][number]>; aviso: (t: string) => void }) {
  const items = sintonias.filter((s) => s.compradorId === c.id).map((s) => ({ s, e: ext.get(s.externaId) })).filter((x) => x.e);
  return (
    <div style={{ marginTop: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <div className="eyebrow">Del Radar (otras páginas)</div>
        <BotonBuscar compradorId={c.id} aviso={aviso} />
      </div>
      {items.length ? (
        <div className="pairs">{items.map(({ s, e }) => <ItemRadar key={e!.id} e={e!} s={s} nombreComprador={c.nombre} aviso={aviso} />)}</div>
      ) : <div className="muted" style={{ fontSize: 13.5 }}>Todavía no hay resultados del Radar para este comprador.</div>}
    </div>
  );
}
