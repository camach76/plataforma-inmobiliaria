'use client';
import { useState } from 'react';
import { Foto } from './Foto';

export function Galeria({ id, fotos, alt }: { id: string; fotos: string[]; alt: string }) {
  const [i, setI] = useState(0);
  const total = Math.max(1, fotos.length);
  const ir = (k: number) => setI((k + total) % total);
  return (
    <div className="gallery">
      <div className="main">
        <Foto id={id + i} url={fotos[i]} alt={alt} />
        {total > 1 && (
          <>
            <button className="nav prev" aria-label="Anterior" onClick={() => ir(i - 1)}>‹</button>
            <button className="nav next" aria-label="Siguiente" onClick={() => ir(i + 1)}>›</button>
          </>
        )}
      </div>
      {fotos.length > 1 && (
        <div className="thumbs">
          {fotos.map((f, k) => (
            <button key={f} className={k === i ? 'on' : ''} onClick={() => setI(k)} aria-label={`Foto ${k + 1}`}>
              <Foto id={id + k} url={f} alt="" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
