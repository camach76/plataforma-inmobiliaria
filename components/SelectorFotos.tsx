'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { EstadoFoto } from '@/lib/fotos-cliente';

type Props = {
  archivos: File[];
  onChange: (f: File[]) => void;
  max: number;
  estados?: EstadoFoto[];
  bloqueado?: boolean;
};

export function SelectorFotos({ archivos, onChange, max, estados = [], bloqueado }: Props) {
  const [arrastrando, setArrastrando] = useState(false);
  const entrada = useRef<HTMLInputElement>(null);
  const urls = useMemo(() => archivos.map((f) => URL.createObjectURL(f)), [archivos]);
  useEffect(() => () => urls.forEach((u) => URL.revokeObjectURL(u)), [urls]);

  function agregar(lista: FileList | null) {
    if (!lista || bloqueado) return;
    const nuevas = Array.from(lista).filter((f) => /^image\//.test(f.type));
    onChange([...archivos, ...nuevas].slice(0, max));
  }

  return (
    <>
      <label
        className={`drop${arrastrando ? ' on' : ''}`}
        onDragEnter={(e) => { e.preventDefault(); setArrastrando(true); }}
        onDragOver={(e) => { e.preventDefault(); setArrastrando(true); }}
        onDragLeave={(e) => { e.preventDefault(); setArrastrando(false); }}
        onDrop={(e) => { e.preventDefault(); setArrastrando(false); agregar(e.dataTransfer.files); }}
      >
        <input ref={entrada} type="file" accept="image/*" multiple hidden disabled={bloqueado}
          onChange={(e) => { agregar(e.target.files); e.target.value = ''; }} />
        <div className="serif" style={{ fontSize: 22 }}>Toque aquí para elegir fotos</div>
        <div className="muted" style={{ fontSize: 13 }}>o arrástrelas · máximo {max} fotos</div>
      </label>
      <div className="previews">
        {archivos.map((f, k) => (
          <div key={`${f.name}-${f.size}-${k}`} className={estados[k] === 'ok' ? 'ok' : ''} style={estados[k] === 'falla' ? { opacity: 0.35 } : undefined}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={urls[k]} alt={`Foto ${k + 1}`} />
            {!bloqueado && (
              <button type="button" className="quitar" aria-label="Quitar foto"
                onClick={(e) => { e.preventDefault(); onChange(archivos.filter((_, i) => i !== k)); }}>×</button>
            )}
          </div>
        ))}
      </div>
    </>
  );
}
