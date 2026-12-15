'use client';
import Link from 'next/link';
import { useState } from 'react';
import { enlaceWhatsApp } from '@/lib/formato';
import { marcarPropiedadRevisada } from '@/lib/precalificacion-acciones';
import { titulo, hace, primerNombre } from '@/lib/panel/texto';
import type { PanelPropiedad } from '@/lib/panel/tipos';
import { PrecioPropiedad } from '../Moneda';
import { useToast } from './Toast';

export function TablaNuevas({ propiedades }: { propiedades: PanelPropiedad[] }) {
  const [revisadas, setRevisadas] = useState<string[]>([]);
  const [toast, aviso] = useToast();
  const lista = propiedades.filter((p) => !revisadas.includes(p.id));

  async function revisar(id: string) {
    setRevisadas((r) => [...r, id]);
    const r = await marcarPropiedadRevisada(id);
    if (r.ok) aviso('Marcada como revisada');
    else { setRevisadas((x) => x.filter((y) => y !== id)); aviso(r.error ?? 'No se pudo guardar.'); }
  }

  return (
    <>
      <div className="muted" style={{ margin: '14px 0', fontSize: 14 }}>Propiedades que llegaron por el formulario de registro y todavía no se revisan.</div>
      <div className="cz-scroll">
        <table className="data">
          <thead><tr><th>Propiedad</th><th>Precio</th><th>Propietario</th><th>Marcas</th><th></th></tr></thead>
          <tbody>
            {lista.map((p) => (
              <tr key={p.id}>
                <td><b>{titulo(p)}</b><div className="muted" style={{ fontSize: 12.5 }}>{p.zona} · {p.id} · {hace(p.fecha)}</div></td>
                <td className="num"><PrecioPropiedad moneda={p.moneda} precio={p.precio} operacion={p.operacion} pequeno /></td>
                <td>{p.propietario}<div className="muted" style={{ fontSize: 12.5 }}>{p.telefono}</div></td>
                <td>
                  {p.visibilidad === 'exclusiva' && <span className="status st-pub">exclusiva</span>}{' '}
                  {p.fotos.length === 0 && <span className="status st-esp">pendiente de fotos</span>}
                </td>
                <td style={{ whiteSpace: 'nowrap', display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <a className="btn ghost sm" target="_blank" rel="noopener noreferrer" href={enlaceWhatsApp(`Hola ${primerNombre(p.propietario)}, le escribimos de INMOBO sobre su propiedad ${p.id}. `, p.telefono)}>WhatsApp</a>
                  <Link className="btn ghost sm" href="/panel/propiedades">Ver ficha</Link>
                  <button className="btn sm" onClick={() => revisar(p.id)}>Marcar revisada</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!lista.length && <div className="empty"><h3>Todo al día</h3>No hay propiedades nuevas por revisar.</div>}
      {toast}
    </>
  );
}
