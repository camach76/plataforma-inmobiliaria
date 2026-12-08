import Link from 'next/link';
import { SelectorMoneda } from '@/components/Moneda';
import { MARCA } from '@/lib/formato';

export function Encabezado() {
  return (
    <header className="top">
      <div className="wrap">
        <Link className="brand" href="/">
          <b>{MARCA}</b>
          <span>Propiedades</span>
        </Link>
        <nav>
          <SelectorMoneda />
          <Link className="btn ghost hide-m" href="/vender">Vender mi propiedad</Link>
          <Link className="btn" href="/sintonia">Encontrar mi Sintonía</Link>
        </nav>
      </div>
    </header>
  );
}
