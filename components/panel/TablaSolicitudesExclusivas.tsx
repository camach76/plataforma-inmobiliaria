'use client';
import { useState } from 'react';
import { enlaceWhatsApp } from '@/lib/formato';
import { ESTADOS_SOLICITUD, ETIQUETA_SOLICITUD, type EstadoSolicitud } from '@/lib/exclusivas-publico';
import { cambiarEstadoSolicitud } from '@/lib/exclusivas-acciones';
import type { PanelSolicitud } from '@/lib/panel/solicitudes-exclusivas';
import { hace, primerNombre } from '@/lib/panel/texto';
import { useToast } from './Toast';

export function TablaSolicitudesExclusivas({ filas }: { filas: PanelSolicitud[] }) {
  const [filtro, setFiltro] = useState<'pendientes' | 'todas'>('pendientes');
  const [estados, setEstados] = useState<Record<string, string>>({});
  const [toast, aviso] = useToast();
  const estadoDe = (f: PanelSolicitud) => estados[f.id] ?? f.estado;
  const lista = filas.filter((f) => filtro === 'todas' || estadoDe(f) === 'nueva');

  async function cambiar(f: PanelSolicitud, nuevo: string) {
    const anterior = estadoDe(f);
    setEstados((e) => ({ ...e, [f.id]: nuevo }));
    const r = await cambiarEstadoSolicitud(f.id, nuevo);
    if (r.ok) aviso(`Estado actualizado: ${ETIQUETA_SOLICITUD[nuevo as EstadoSolicitud]}`);
    else { setEstados((e) => ({ ...e, [f.id]: anterior })); aviso(r.error); }
  }

  return (
    <>
      <div className="toolbar">
        <div className="seg">
          <button className={filtro === 'pendientes' ? 'on' : ''} onClick={() => setFiltro('pendientes')}>Nuevas</button>
          <button className={filtro === 'todas' ? 'on' : ''} onClick={() => setFiltro('todas')}>Todas</button>
        </div>
        <span className="muted" style={{ marginLeft: 'auto', fontSize: 13 }}>{lista.length} solicitudes</span>
      </div>
      <div className="cz-scroll">
        <table className="data">
          <thead><tr><th>Cliente</th><th>Teléfono</th><th>Correo</th><th>Propiedad</th><th>Estado</th><th></th></tr></thead>
          <tbody>
            {lista.map((f) => (
              <tr key={f.id}>
                <td><b>{f.cliente}</b><div className="muted" style={{ fontSize: 12.5 }}>{hace(f.fecha)}</div></td>
                <td>{f.telefono ? `+502 ${f.telefono}` : '—'}</td>
                <td>{f.correo || '—'}</td>
                <td><b>{f.propiedad}</b><div className="muted" style={{ fontSize: 12.5 }}>{f.propiedadId}</div></td>
                <td>
                  <select className="st" value={estadoDe(f)} aria-label="Cambiar estado" onChange={(e) => cambiar(f, e.target.value)}>
                    {ESTADOS_SOLICITUD.map((s) => <option key={s} value={s}>{ETIQUETA_SOLICITUD[s]}</option>)}
                  </select>
                </td>
                <td style={{ whiteSpace: 'nowrap' }}>
                  {f.telefono
                    ? <a className="btn ghost sm" target="_blank" rel="noopener noreferrer"
                        href={enlaceWhatsApp(`Hola ${primerNombre(f.cliente)}, le escribimos de INMOBO. Vimos su interés en la propiedad exclusiva ${f.propiedadId}. `, `502${f.telefono}`)}>WhatsApp</a>
                    : <span className="muted" style={{ fontSize: 12.5 }}>Sin teléfono</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!lista.length && <div className="empty"><h3>Sin solicitudes</h3>No hay solicitudes de exclusivas {filtro === 'pendientes' ? 'nuevas' : 'todavía'}.</div>}
      {toast}
    </>
  );
}
