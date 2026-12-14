import Link from 'next/link';
import { numero } from '@/lib/formato';
import { type PropiedadPublica, tituloDe } from '@/lib/propiedades';
import { Foto } from './Foto';
import { Monto, PrecioPropiedad } from './Moneda';
import { aMoneda } from '@/lib/moneda';

export function Especificaciones({ p }: { p: PropiedadPublica }) {
  return (
    <div className="specs">
      {p.dormitorios != null && <span>{p.dormitorios} dorm.</span>}
      {p.banos != null && <span>{p.banos} baños</span>}
      {p.parqueos != null && <span>{p.parqueos} parqueos</span>}
      {p.m2c != null && <span>{numero(p.m2c)} m²</span>}
    </div>
  );
}

export function Tarjeta({ p, sintonias = 0, cuota }: { p: PropiedadPublica; sintonias?: number; cuota?: string }) {
  const nueva = Date.now() - new Date(p.fecha).getTime() < 7 * 864e5;
  return (
    <Link className="card" href={`/propiedad/${p.id}`}>
      <div className="img">
        <Foto id={p.id} url={p.fotos[0]} alt={`${p.tipo} en ${p.zona}`} />
        <div className="badges">
          {p.esEjemplo && <span className="badge ej">Ejemplo</span>}
          {nueva && !p.esEjemplo && <span className="badge">Nueva</span>}
          {sintonias >= 2 && <span className="badge hot">{sintonias} compradores en sintonía</span>}
          {p.operacion === 'Rentar' && <span className="badge">En renta</span>}
          {p.operacion === 'Cualquiera de las dos' && <span className="badge">Venta o renta</span>}
        </div>
      </div>
      <div className="body">
        <span className="eyebrow">{p.zona}</span>
        <h3 className="title">{tituloDe(p)}</h3>
        <div className="price"><PrecioPropiedad moneda={p.moneda} precio={p.precio} operacion={p.operacion} /></div>
        {p.operacion === 'Cualquiera de las dos' && p.precioRenta != null && (
          <div className="muted" style={{ fontSize: 13.5 }}>o renta <Monto moneda={aMoneda(p.monedaRenta)} valor={p.precioRenta} sufijo=" / mes" etiqueta="Renta" pequeno /></div>
        )}
        {cuota && <div className="cuota-tag">{cuota}</div>}
        <Especificaciones p={p} />
      </div>
    </Link>
  );
}
