'use client';
import Link from 'next/link';
import { Fragment, useMemo, useState } from 'react';
import { cambiarEstadoPropiedad } from '@/lib/panel/acciones';
import { enlaceWhatsApp } from '@/lib/formato';
import { Monto, PrecioPropiedad } from '../Moneda';
import { aMoneda } from '@/lib/moneda';
import { precioTxt, hace, titulo, primerNombre } from '@/lib/panel/texto';
import { ESTADOS_PROPIEDAD, type PanelComprador, type PanelPropiedad, type PanelSintonia, propiedadActiva } from '@/lib/panel/tipos';
import { Anillo } from '../Anillo';
import { Foto } from '../Foto';
import { SelectorEstado } from './SelectorEstado';
import { useToast } from './Toast';

const GRUPOS = ['Activas', 'Esperando fotos', 'Cerradas', 'Todas'] as const;

type Props = { propiedades: PanelPropiedad[]; compradores: PanelComprador[]; sintonias: PanelSintonia[]; origen: string };

export function TablaPropiedades({ propiedades, compradores, sintonias, origen }: Props) {
  const [grupo, setGrupo] = useState<(typeof GRUPOS)[number]>('Activas');
  const [q, setQ] = useState('');
  const [abiertas, setAbiertas] = useState<Record<string, boolean>>({});
  const [toast, aviso] = useToast();
  const comp = useMemo(() => new Map(compradores.map((c) => [c.id, c])), [compradores]);

  const lista = propiedades.filter((p) => {
    if (grupo === 'Activas' && !propiedadActiva(p)) return false;
    if (grupo === 'Esperando fotos' && p.estado !== 'Esperando fotos') return false;
    if (grupo === 'Cerradas' && propiedadActiva(p)) return false;
    const t = q.trim().toLowerCase();
    if (t && !`${p.id} ${p.tipo} ${p.zona} ${p.propietario} ${p.condominio} ${p.visibilidad}`.toLowerCase().includes(t)) return false;
    return true;
  });
  const altasPorProp: Record<string, number> = {};
  sintonias.forEach((s) => { if (s.tipo === 'Sintonía') altasPorProp[s.propiedadId] = (altasPorProp[s.propiedadId] ?? 0) + 1; });

  const linkFotos = (p: PanelPropiedad) => `${origen}/fotos/${p.id}?t=${p.tokenFotos}`;
  async function copiar(texto: string) {
    try { await navigator.clipboard.writeText(texto); aviso('Link copiado'); } catch { window.prompt('Copie el link:', texto); }
  }

  return (
    <>
      <div className="toolbar">
        <div className="seg">
          {GRUPOS.map((g) => <button key={g} className={g === grupo ? 'on' : ''} onClick={() => setGrupo(g)}>{g}</button>)}
        </div>
        <input placeholder="Buscar por código, zona, propietario…" value={q} onChange={(e) => setQ(e.target.value)} />
        <span className="muted" style={{ marginLeft: 'auto', fontSize: 13 }}>{lista.length} propiedades</span>
      </div>
      <table className="data">
        <thead><tr><th></th><th>Propiedad</th><th>Precio</th><th>Estado</th><th className="hide-m">Fotos</th><th>Sintonía</th><th className="hide-m">Propietario</th><th></th></tr></thead>
        <tbody>
          {lista.map((p) => {
            const abierto = abiertas[p.id];
            const pares = sintonias.filter((s) => s.propiedadId === p.id);
            const n = altasPorProp[p.id];
            const linkPublico = p.estado === 'Publicada' && !p.privado ? `${origen}/propiedad/${p.id}` : '';
            return (
              <Fragment key={p.id}>
                <tr className="row" onClick={(e) => { if ((e.target as HTMLElement).closest('select,button,a')) return; setAbiertas((a) => ({ ...a, [p.id]: !a[p.id] })); }}>
                  <td><div className="th-img"><Foto id={p.id} url={p.fotos[0]} alt={titulo(p)} /></div></td>
                  <td><b>{titulo(p)}</b>
                    <div className="muted" style={{ fontSize: 13 }}>{p.zona} · {p.id} · {hace(p.fecha)}{p.visibilidad === 'exclusiva' ? <> · <b>exclusiva</b></> : p.privado && <> · <b>privada</b></>}{p.fotos.length === 0 && <> · <b>pendiente de fotos</b></>}</div></td>
                  <td className="num"><PrecioPropiedad moneda={p.moneda} precio={p.precio} operacion={p.operacion} pequeno /></td>
                  <td>
                    {p.estado === 'Esperando fotos' && p.fotos.length === 0
                      ? <span className="status st-esp">Esperando fotos</span>
                      : <SelectorEstado actual={p.estado} opciones={ESTADOS_PROPIEDAD} aviso={aviso} guardar={(e) => cambiarEstadoPropiedad(p.id, e)} />}
                  </td>
                  <td className="hide-m num">{p.fotos.length}</td>
                  <td>{n ? <span className="status st-pub">{n} comprador{n > 1 ? 'es' : ''}</span> : <span className="muted">—</span>}</td>
                  <td className="hide-m">{p.propietario}<div className="muted" style={{ fontSize: 12.5 }}>{p.telefono}</div></td>
                  <td style={{ whiteSpace: 'nowrap' }}><button className="btn ghost sm" onClick={() => copiar(linkFotos(p))}>Link de fotos</button></td>
                </tr>
                {abierto && (
                  <tr className="det"><td></td><td colSpan={7}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.4fr', gap: 24, padding: '6px 0' }}>
                      <div style={{ fontSize: 13.5, lineHeight: 1.8 }}>
                        <div className="eyebrow" style={{ marginBottom: 4 }}>Datos confidenciales</div>
                        <div><span className="muted">Dirección:</span> {p.direccion || '—'}</div>
                        <div><span className="muted">Precio mínimo:</span> <Monto moneda={aMoneda(p.moneda)} valor={p.precioMinimo} etiqueta="Original" /></div>
                        <div><span className="muted">Condominio o edificio:</span> {p.condominioNota || '—'}</div>
                        <div><span className="muted">Servicio:</span> {p.servicio || '—'}</div>
                        <div><span className="muted">Publicación:</span> {p.visibilidad === 'exclusiva' ? 'Exclusiva INMOBO' : 'Abierta al público'}</div>
                        {p.visibilidad === 'exclusiva' && <div><span className="muted">Abogado de confianza:</span> {p.abogado || '—'}</div>}
                        {p.precioRenta != null && <div><span className="muted">Renta mensual:</span> <Monto moneda={p.monedaRenta} valor={p.precioRenta} etiqueta="Original" sufijo=" / mes" /></div>}
                        <div><span className="muted">Hipoteca:</span> {p.bancoHipoteca || 'Sin hipoteca registrada'}</div>
                        <div><span className="muted">Fotos:</span> {p.fotos.length ? `${p.fotos.length} subidas` : 'Pendiente de fotos'}{p.fotosProfesionales && ' · INMOBO toma fotos profesionales'}</div>
                        {p.estudioInmobo && <div><span className="muted">¿Quiere estudio de mercado INMOBO?</span> {p.estudioInmobo}</div>}
                        {(p.avaluoUrl || p.estudioUrl) && (
                          <div>
                            {p.avaluoUrl && <a target="_blank" rel="noopener noreferrer" href={p.avaluoUrl}>Ver avalúo</a>}
                            {p.avaluoUrl && p.estudioUrl && ' · '}
                            {p.estudioUrl && <a target="_blank" rel="noopener noreferrer" href={p.estudioUrl}>Ver estudio de mercado</a>}
                          </div>
                        )}
                        <div><span className="muted">Correo:</span> {p.correo || '—'}</div>
                        {p.correoGoogle && <div><span className="muted">Cuenta de Google:</span> {p.correoGoogle}</div>}
                        <div style={{ marginTop: 10, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                          <a className="btn ghost sm" target="_blank" rel="noopener noreferrer" href={enlaceWhatsApp(`Hola ${primerNombre(p.propietario)}, `, p.telefono)}>WhatsApp al propietario</a>
                          <Link className="btn ghost sm" href={`/panel/propiedades/${p.id}/estudio`}>Estudio de renta</Link>
                          {linkPublico && <a className="btn ghost sm" target="_blank" rel="noopener noreferrer" href={linkPublico}>Ver en el catálogo</a>}
                        </div>
                      </div>
                      <div>
                        <div className="eyebrow" style={{ marginBottom: 8 }}>Compradores en sintonía</div>
                        {pares.length ? (
                          <div className="pairs">
                            {pares.map((s) => {
                              const c = comp.get(s.compradorId);
                              if (!c) return null;
                              const msg = `Hola ${primerNombre(c.nombre)}, encontramos una propiedad con alta Sintonía con lo que busca: ${p.tipo} en ${p.zona}, ${precioTxt(p)}.${linkPublico ? ' ' + linkPublico : ''}`;
                              return (
                                <div className="pair" key={s.compradorId}>
                                  <Anillo score={s.score} size={46} />
                                  <div><div className="t">{c.nombre}{s.tipo === 'Casi' && <> <span className="status st-esp">casi</span></>}</div><div className="x">{s.explicacion}</div></div>
                                  <a className="btn ghost sm" target="_blank" rel="noopener noreferrer" href={enlaceWhatsApp(msg, c.telefono)}>Enviar</a>
                                </div>
                              );
                            })}
                          </div>
                        ) : <div className="muted" style={{ fontSize: 13.5 }}>Todavía no hay compradores con sintonía para esta propiedad.</div>}
                      </div>
                    </div>
                  </td></tr>
                )}
              </Fragment>
            );
          })}
        </tbody>
      </table>
      {!lista.length && <div className="empty"><h3>Sin propiedades</h3>No hay propiedades con ese filtro.</div>}
      {toast}
    </>
  );
}
