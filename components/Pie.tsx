import Link from 'next/link';
import { LEMA, MARCA, enlaceWhatsApp } from '@/lib/formato';

export function Pie() {
  return (
    <footer style={{ borderTop: '1px solid var(--line)', padding: '36px 0', marginTop: 10 }}>
      <div className="wrap" style={{ display: 'flex', justifyContent: 'space-between', gap: 20, flexWrap: 'wrap', alignItems: 'center' }}>
        <div>
          <div className="brand"><b>{MARCA}</b><span>Propiedades</span></div>
          <div className="muted" style={{ fontSize: 13, marginTop: 6 }}>{LEMA}</div>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Link className="btn ghost" href="/vender">¿Quiere vender o rentar? Registre su propiedad</Link>
          <a className="btn ghost" target="_blank" rel="noopener noreferrer" href={enlaceWhatsApp('Hola, quiero información sobre sus propiedades')}>WhatsApp</a>
        </div>
      </div>
    </footer>
  );
}
