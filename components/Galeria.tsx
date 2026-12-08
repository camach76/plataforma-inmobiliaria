'use client';
import { useState } from 'react';
import { Foto } from './Foto';

/** Una foto grande y hasta cuatro pequeñas; al tocar cualquiera se abre el visor con todas. */
export function Galeria({ id, fotos, alt }: { id: string; fotos: string[]; alt: string }) {
  const [visor, setVisor] = useState<number | null>(null);
  const total = fotos.length;
  const chicas = total >= 5 ? 4 : total >= 3 ? 2 : total === 2 ? 1 : 0;
  const mostradas = [0, ...Array.from({ length: chicas }, (_, k) => k + 1)];
  const extra = total - mostradas.length;
  const ir = (k: number) => setVisor((k + total) % total);

  return (
    <>
      <div className={`galeria s${chicas}`}>
        {mostradas.map((k) => (
          <button key={k} type="button" className={'g' + (k === 0 ? ' grande' : '')} aria-label={`Ver foto ${k + 1}`}
            onClick={() => total && setVisor(k)} disabled={!total}>
            <Foto id={id + k} url={fotos[k]} alt={k === 0 ? alt : ''} />
            {k === mostradas[mostradas.length - 1] && extra > 0 && <span className="mas">+{extra} fotos</span>}
          </button>
        ))}
      </div>
      {visor != null && (
        <div className="visor" role="dialog" aria-modal="true" aria-label="Fotos de la propiedad" onClick={() => setVisor(null)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={fotos[visor]} alt={alt} onClick={(e) => e.stopPropagation()} />
          <button type="button" className="x" aria-label="Cerrar" onClick={() => setVisor(null)}>×</button>
          {total > 1 && (
            <>
              <button type="button" className="a" aria-label="Anterior" onClick={(e) => { e.stopPropagation(); ir(visor - 1); }}>‹</button>
              <button type="button" className="s" aria-label="Siguiente" onClick={(e) => { e.stopPropagation(); ir(visor + 1); }}>›</button>
            </>
          )}
        </div>
      )}
    </>
  );
}
