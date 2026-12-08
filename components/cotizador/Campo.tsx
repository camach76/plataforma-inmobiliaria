'use client';

/** Casilla numérica con deslizador. */
export function Campo({ etiqueta, valor, onCambio, min, max, paso, sufijo, ayuda, sliderMin, sliderMax, half }: {
  etiqueta: string; valor: number | null; onCambio: (v: number | null) => void;
  min: number; max: number; paso: number; sufijo?: string; ayuda?: string; sliderMin?: number; sliderMax?: number; half?: boolean;
}) {
  const sMin = sliderMin ?? min, sMax = sliderMax ?? max;
  const fuera = valor != null && (valor < min || valor > max);
  return (
    <div className={'field' + (half ? ' half' : '') + (fuera || valor == null ? ' bad' : '')}>
      <label className="lbl">{etiqueta}{sufijo ? <span className="muted"> ({sufijo})</span> : null}</label>
      <input className="inp" type="number" inputMode="decimal" min={min} max={max} step={paso}
        value={valor ?? ''} onChange={(e) => onCambio(e.target.value === '' ? null : Number(e.target.value))} />
      <input type="range" className="cz-range" min={sMin} max={sMax} step={paso}
        value={valor == null ? sMin : Math.min(Math.max(valor, sMin), sMax)}
        onChange={(e) => onCambio(Number(e.target.value))} aria-label={etiqueta} />
      {ayuda && <div className="muted" style={{ fontSize: 12.5 }}>{ayuda}</div>}
    </div>
  );
}
