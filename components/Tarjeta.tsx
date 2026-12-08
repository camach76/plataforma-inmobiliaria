import Link from 'next/link';
import { numero } from '@/lib/formato';
import { type PropiedadPublica, tituloDe } from '@/lib/propiedades';
import { PrecioPropiedad } from './Moneda';
import { Foto } from './Foto';

export function Especificaciones({ p }: { p: PropiedadPublica }) {
  const ic = { fill: 'none', strokeWidth: 1.6, viewBox: '0 0 24 24' } as const;
  return (
    <div className="specs">
      {p.dormitorios != null && <span><svg {...ic}><path d="M3 18v-7a2 2 0 012-2h14a2 2 0 012 2v7M3 14h18M7 9V6h10v3" /></svg>{p.dormitorios} dorm.</span>}
      {p.banos != null && <span><svg {...ic}><path d="M4 12h16v3a4 4 0 01-4 4H8a4 4 0 01-4-4v-3zM6 12V6a2 2 0 014 0" /></svg>{p.banos} baños</span>}
      {p.parqueos != null && <span><svg {...ic}><path d="M5 16V11l2-5h10l2 5v5M5 16h14M7 16v2M17 16v2M5 11h14" /></svg>{p.parqueos} parq.</span>}
      {p.m2c != null && <span><svg {...ic}><path d="M4 4h16v16H4zM4 9h5V4" /></svg>{numero(p.m2c)} m²</span>}
    </div>
  );
}

export function Tarjeta({ p }: { p: PropiedadPublica }) {
  const nueva = Date.now() - new Date(p.fecha).getTime() < 7 * 864e5;
  return (
    <Link className="card" href={`/propiedad/${p.id}`}>
      <div className="img">
        <Foto id={p.id} url={p.fotos[0]} alt={`${p.tipo} en ${p.zona}`} />
        <div className="badges">
          {p.esEjemplo && <span className="badge ej">Ejemplo</span>}
          {nueva && !p.esEjemplo && <span className="badge">Nueva</span>}
          {p.operacion === 'Rentar' && <span className="badge">En renta</span>}
        </div>
      </div>
      <div className="body">
        <div className="eyebrow">{p.zona}</div>
        <div className="title">{tituloDe(p)}</div>
        <div className="price"><PrecioPropiedad moneda={p.moneda} precio={p.precio} operacion={p.operacion} /></div>
        <Especificaciones p={p} />
      </div>
    </Link>
  );
}
