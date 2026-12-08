'use client';
import Link from 'next/link';
import { useState } from 'react';

export function ElegirPropiedad({ opciones }: { opciones: { id: string; texto: string }[] }) {
  const [id, setId] = useState(opciones[0]?.id ?? '');
  return (
    <div className="box" style={{ maxWidth: 640 }}>
      <label className="lbl" htmlFor="cz-prop">Propiedad en venta</label>
      <select id="cz-prop" className="inp" value={id} onChange={(e) => setId(e.target.value)}>
        {opciones.map((o) => <option key={o.id} value={o.id}>{o.texto}</option>)}
      </select>
      <Link className="btn" style={{ marginTop: 18 }} href={`/propiedad/${id}/cotizar`}>Calcular mi cuota</Link>
    </div>
  );
}
