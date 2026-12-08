'use client';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { agregarFuente, alternarFuente } from '@/lib/radar/acciones';
import type { PanelFuente } from '@/lib/radar/tipos';
import { useToast } from './Toast';

export function TablaFuentes({ fuentes, esAdmin }: { fuentes: PanelFuente[]; esAdmin: boolean }) {
  const [toast, aviso] = useToast();
  const [pendiente, iniciar] = useTransition();
  const [nombre, setNombre] = useState('');
  const [dominio, setDominio] = useState('');
  const [error, setError] = useState('');
  const router = useRouter();

  function alternar(f: PanelFuente) {
    if (!f.activo && /verificar/i.test(f.notas ?? '') &&
      !window.confirm(`El dominio «${f.dominio}» todavía dice «Verificar dominio». ¿Confirma que es el correcto y quiere activarlo?`)) return;
    iniciar(async () => {
      const r = await alternarFuente(f.id, !f.activo);
      if (r.ok) { aviso(f.activo ? 'Fuente desactivada' : 'Fuente activada'); router.refresh(); } else aviso(r.error);
    });
  }

  return (
    <>
      <p className="muted" style={{ marginTop: 0 }}>El Radar solo busca en las fuentes activas. Las que dicen «Verificar dominio» empiezan desactivadas: confirme que el dominio es el correcto antes de activarlas.
        {!esAdmin && ' Solo un administrador puede cambiarlas.'}</p>
      <table className="data">
        <thead><tr><th>Fuente</th><th>Dominio</th><th>Notas</th><th>Estado</th><th></th></tr></thead>
        <tbody>
          {fuentes.map((f) => (
            <tr key={f.id}>
              <td><b>{f.nombre}</b></td>
              <td>{f.dominio}</td>
              <td className="muted">{f.notas}</td>
              <td><span className={`status ${f.activo ? 'st-pub' : 'st-off'}`}>{f.activo ? 'Activa' : 'Desactivada'}</span></td>
              <td>{esAdmin && <button className="btn ghost sm" disabled={pendiente} onClick={() => alternar(f)}>{f.activo ? 'Desactivar' : 'Activar'}</button>}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {esAdmin && (
        <div className="box" style={{ marginTop: 18 }}>
          <h3>Agregar fuente</h3>
          <div className="sub">Queda desactivada hasta que usted la active.</div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <input className="inp" style={{ flex: '1 1 200px', margin: 0 }} placeholder="Nombre (ej. Mi Portal)" value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={80} />
            <input className="inp" style={{ flex: '1 1 200px', margin: 0 }} placeholder="Dominio (ej. miportal.com)" value={dominio} onChange={(e) => setDominio(e.target.value)} maxLength={120} />
            <button className="btn" disabled={pendiente || !nombre.trim() || !dominio.trim()} onClick={() => iniciar(async () => {
              setError('');
              const r = await agregarFuente({ nombre, dominio });
              if (!r.ok) return setError(r.error);
              setNombre(''); setDominio(''); aviso('Fuente agregada (desactivada)'); router.refresh();
            })}>Agregar</button>
          </div>
          <div className="err" role="alert">{error}</div>
        </div>
      )}
      {toast}
    </>
  );
}
