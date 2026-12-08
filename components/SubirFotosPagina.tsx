'use client';
import Link from 'next/link';
import { useState } from 'react';
import { type EstadoFoto, subirFotos } from '@/lib/fotos-cliente';
import { MAX_FOTOS } from '@/lib/formularios';
import { SelectorFotos } from './SelectorFotos';

type Props = { id: string; token: string; yaTiene: number; privado: boolean };

export function SubirFotosPagina({ id, token, yaTiene, privado }: Props) {
  const [archivos, setArchivos] = useState<File[]>([]);
  const [estados, setEstados] = useState<EstadoFoto[]>([]);
  const [trabajando, setTrabajando] = useState(false);
  const [error, setError] = useState('');
  const [listo, setListo] = useState<{ subidas: number; total: number; publicada: boolean } | null>(null);
  const cupo = MAX_FOTOS - yaTiene;

  async function enviar() {
    setError('');
    setTrabajando(true);
    setEstados(archivos.map(() => 'pendiente'));
    const r = await subirFotos(id, token, archivos, (k, e) => setEstados((prev) => { const c = [...prev]; c[k] = e; return c; }));
    setTrabajando(false);
    if (!r.ok) return setError(r.error);
    setListo(r);
  }

  const hechas = estados.filter((e) => e === 'ok' || e === 'falla').length;
  return (
    <>
      <p className="muted">Ya tiene <b>{yaTiene}</b> {yaTiene === 1 ? 'foto' : 'fotos'}. Puede agregar hasta {Math.max(0, cupo)} más.
        Recomendamos al menos 15: fachada, sala, cocina, cada dormitorio, baños y jardín, con luz de día y el teléfono horizontal.</p>
      {cupo > 0 && !listo && (
        <>
          <SelectorFotos archivos={archivos} onChange={setArchivos} max={cupo} estados={estados} bloqueado={trabajando} />
          {trabajando && <div className="bar"><i style={{ width: `${Math.round((100 * hechas) / Math.max(1, archivos.length))}%` }} /></div>}
          <div className="err">{error}</div>
          <div className="wiz-foot">
            <span className="muted" style={{ fontSize: 13 }}>{archivos.length} {archivos.length === 1 ? 'foto elegida' : 'fotos elegidas'}</span>
            <button className="btn" disabled={!archivos.length || trabajando} onClick={enviar}>
              {trabajando ? `Subiendo ${Math.min(hechas + 1, archivos.length)} de ${archivos.length}…` : 'Subir fotos'}
            </button>
          </div>
        </>
      )}
      {cupo <= 0 && !listo && <div className="okbox">Esta propiedad ya tiene el máximo de {MAX_FOTOS} fotos.</div>}
      {listo && (
        <div className="okbox">
          <div className="serif" style={{ fontSize: 26 }}>
            {listo.publicada && !privado ? 'Su propiedad ya está publicada.' : 'Fotos recibidas.'}
          </div>
          {listo.subidas} {listo.subidas === 1 ? 'foto recibida' : 'fotos recibidas'} (ahora tiene {listo.total}).
          {privado && ' Su propiedad es un listado privado: solo la mostraremos a compradores verificados.'}
          <div style={{ marginTop: 14 }}>
            {listo.publicada && !privado && <Link className="btn" href={`/propiedad/${id}`}>Ver mi propiedad</Link>}
          </div>
        </div>
      )}
    </>
  );
}
