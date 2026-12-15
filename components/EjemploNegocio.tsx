'use client';
import { useState } from 'react';

// Cifras de ejemplo (no son de una propiedad real): 420 m², cuota y mantenimiento fijos.
const M2 = 420, CUOTA = 3514, MANT = 500, VACIO_Y_ADM = 0.92;

/** Tarjeta "Como negocio · ejemplo" de la portada, con el deslizador de renta. */
export function EjemploNegocio() {
  const [renta, setRenta] = useState(23);
  const queda = Math.round(renta * M2 * VACIO_Y_ADM - CUOTA - MANT);
  const rentable = queda > 0;
  return (
    <div className="ej-neg">
      <div className="cab">
        <b>Como negocio · ejemplo</b>
        <span className="sello" style={rentable ? undefined : { background: '#F5ECDD', color: '#6E5434' }}>{rentable ? 'Rentable' : 'No se paga sola'}</span>
      </div>
      <div className="mini-datos">
        <div><small>Renta por m²</small><strong>US${renta} <span style={{ fontSize: 15 }}>/ m²</span></strong></div>
        <div><small>Le queda al mes</small><strong style={{ color: rentable ? 'var(--inmobo-cta)' : '#A32017' }}>{queda < 0 ? '-' : ''}US${Math.abs(queda).toLocaleString('en-US')}</strong></div>
        <div><small>Cuota · BAM 7.20 % a 10 años</small><strong style={{ fontSize: 22 }}>US${CUOTA.toLocaleString('en-US')}</strong></div>
        <div><small>Mantenimiento</small><strong style={{ fontSize: 22 }}>US${MANT}</strong></div>
      </div>
      <label style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 14, fontWeight: 600 }}>Pruebe otra renta por m²
        <input type="range" min={10} max={30} value={renta} onChange={(e) => setRenta(Number(e.target.value))} aria-label="Renta por metro cuadrado" />
      </label>
      <span style={{ fontSize: 12, color: '#5B6B68' }}>Cifras de ejemplo. Análisis de referencia, no es asesoría financiera.</span>
    </div>
  );
}
