'use client';
import { useEffect, useRef } from 'react';

/** Ventana emergente: se cierra con Escape o tocando fuera; en el celular sube desde abajo. */
export function Modal({ titulo, alCerrar, children }: { titulo: string; alCerrar: () => void; children: React.ReactNode }) {
  const cerrar = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const previo = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    cerrar.current?.focus();
    const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape') alCerrar(); };
    window.addEventListener('keydown', tecla);
    return () => { document.body.style.overflow = previo; window.removeEventListener('keydown', tecla); };
  }, [alCerrar]);
  return (
    <div className="modal-fondo" onMouseDown={(e) => { if (e.target === e.currentTarget) alCerrar(); }}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={titulo}>
        <div className="modal-cab">
          <h2>{titulo}</h2>
          <button ref={cerrar} type="button" className="modal-x" aria-label="Cerrar" onClick={alCerrar}>×</button>
        </div>
        {children}
      </div>
    </div>
  );
}
