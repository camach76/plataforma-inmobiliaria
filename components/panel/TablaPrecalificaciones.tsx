'use client';
import { useState } from 'react';
import { enlaceWhatsApp, numero } from '@/lib/formato';
import { cambiarEstadoPrecalificacion } from '@/lib/precalificacion-acciones';
import { ESTADOS_PRECAL, ETIQUETA_PRECAL } from '@/lib/precalificacion';
import type { PanelPrecal } from '@/lib/panel/precalificaciones';
import { hace, primerNombre } from '@/lib/panel/texto';
import { useToast } from './Toast';

export function TablaPrecalificaciones({ filas }: { filas: PanelPrecal[] }) {
  const [filtro, setFiltro] = useState<'pendientes' | 'todas'>('pendientes');
  const [estados, setEstados] = useState<Record<string, string>>({});
  const [toast, aviso] = useToast();
  const estadoDe = (f: PanelPrecal) => estados[f.id] ?? f.estado;
  const lista = filas.filter((f) => filtro === 'todas' || estadoDe(f) === 'nueva');

  async function cambiar(f: PanelPrecal, nuevo: string) {
    const anterior = estadoDe(f);
    setEstados((e) => ({ ...e, [f.id]: nuevo }));
    const r = await cambiarEstadoPrecalificacion(f.id, nuevo);
    if (r.ok) aviso(`Estado actualizado: ${ETIQUETA_PRECAL[nuevo as keyof typeof ETIQUETA_PRECAL]}`);
    else { setEstados((e) => ({ ...e, [f.id]: anterior })); aviso(r.error); }
  }

  return (
    <>
      <div className="toolbar">
        <div className="seg">
          <button className={filtro === 'pendientes' ? 'on' : ''} onClick={() => setFiltro('pendientes')}>Pendientes</button>
          <button className={filtro === 'todas' ? 'on' : ''} onClick={() => setFiltro('todas')}>Todas</button>
        </div>
        <span className="muted" style={{ marginLeft: 'auto', fontSize: 13 }}>{lista.length} solicitudes</span>
      </div>
      <div className="cz-scroll">
        <table className="data">
          <thead><tr><th>Propiedad</th><th>Banco</th><th>Cliente</th><th>Ingresos</th><th>NIT</th><th>Estado</th><th></th></tr></thead>
          <tbody>
            {lista.map((f) => (
              <tr key={f.id}>
                <td><b>{f.propiedad}</b><div className="muted" style={{ fontSize: 12.5 }}>{f.propiedadId} · {hace(f.fecha)}</div></td>
                <td>{f.banco}</td>
                <td>{f.nombre}<div className="muted" style={{ fontSize: 12.5 }}>{f.correo}</div></td>
                <td>{f.monedaIngresos} {numero(f.ingresos)}</td>
                <td>{f.nit}</td>
                <td>
                  <select className="st" value={estadoDe(f)} aria-label="Cambiar estado" onChange={(e) => cambiar(f, e.target.value)}>
                    {ESTADOS_PRECAL.map((s) => <option key={s} value={s}>{ETIQUETA_PRECAL[s]}</option>)}
                  </select>
                </td>
                <td style={{ whiteSpace: 'nowrap' }}>
                  <a className="btn ghost sm" target="_blank" rel="noopener noreferrer"
                    href={enlaceWhatsApp(`Hola ${primerNombre(f.nombre)}, le escribimos de INMOBO sobre su precalificación con ${f.banco}. `, f.telefono)}>WhatsApp</a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!lista.length && <div className="empty"><h3>Sin solicitudes</h3>No hay precalificaciones {filtro === 'pendientes' ? 'pendientes' : 'todavía'}.</div>}
      {toast}
    </>
  );
}
