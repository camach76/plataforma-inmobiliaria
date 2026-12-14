'use client';
import { useEffect, useRef, useState } from 'react';

/**
 * Casilla numérica con deslizador, sincronizados en las dos direcciones.
 * Se puede borrar y escribir libremente: el valor se revisa al salir del campo, no mientras escribe.
 * Si queda por debajo del mínimo o por encima del máximo, se ajusta y se avisa.
 */
export function Campo({ etiqueta, valor, onCambio, min, max, paso, sufijo, ayuda, sliderMin, sliderMax, half, avisoMin, avisoMax }: {
  etiqueta: string; valor: number | null; onCambio: (v: number | null) => void;
  min: number; max: number; paso: number; sufijo?: string; ayuda?: string; sliderMin?: number; sliderMax?: number; half?: boolean;
  avisoMin?: string; avisoMax?: string;
}) {
  const sMin = sliderMin ?? min, sMax = sliderMax ?? max;
  const comoTexto = (v: number | null) => (v == null ? '' : String(v));
  const [texto, setTexto] = useState(comoTexto(valor));
  const [aviso, setAviso] = useState('');
  const editando = useRef(false);

  // Si el valor cambia desde fuera (deslizador, cambio de banco), la casilla lo sigue, salvo mientras se escribe
  useEffect(() => { if (!editando.current) setTexto(comoTexto(valor)); }, [valor]);

  function salir() {
    editando.current = false;
    const t = texto.trim().replace(',', '.');
    const n = t === '' ? NaN : Number(t);
    if (!Number.isFinite(n)) { setTexto(comoTexto(valor)); setAviso(''); return; } // vacío o inválido: vuelve al último valor bueno
    if (n < min) { setAviso(avisoMin ?? `El mínimo es ${min}.`); setTexto(String(min)); onCambio(min); return; }
    if (n > max) { setAviso(avisoMax ?? `El máximo es ${max}.`); setTexto(String(max)); onCambio(max); return; }
    setAviso('');
    setTexto(String(n));
    onCambio(n);
  }

  return (
    <div className={'field' + (half ? ' half' : '') + (aviso ? ' bad' : '')}>
      <label className="lbl">{etiqueta}{sufijo ? <span className="muted"> ({sufijo})</span> : null}</label>
      <input className="inp" type="text" inputMode="decimal" autoComplete="off" value={texto}
        onFocus={() => { editando.current = true; }}
        onChange={(e) => {
          const t = e.target.value.replace(/[^0-9.,]/g, '');
          setTexto(t);
          setAviso('');
          const n = Number(t.replace(',', '.'));
          // Mientras escribe, el resultado se actualiza solo si lo escrito ya es un valor permitido
          if (t !== '' && Number.isFinite(n) && n >= min && n <= max) onCambio(n);
        }}
        onBlur={salir}
        onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} />
      <input type="range" className="cz-range" min={sMin} max={sMax} step={paso}
        value={valor == null ? sMin : Math.min(Math.max(valor, sMin), sMax)}
        onChange={(e) => { setAviso(''); onCambio(Number(e.target.value)); }} aria-label={etiqueta} />
      {aviso && <div className="err" role="alert" style={{ minHeight: 0 }}>{aviso}</div>}
      {ayuda && <div className="muted" style={{ fontSize: 12.5 }}>{ayuda}</div>}
    </div>
  );
}
