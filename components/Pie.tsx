import Link from 'next/link';
import { LEMA, MARCA } from '@/lib/formato';

export function Pie() {
  const wa = String(process.env.NEXT_PUBLIC_WHATSAPP_EMPRESA ?? '').replace(/\D/g, '');
  const tel = wa.length >= 11 ? `+${wa.slice(0, 3)} ${wa.slice(3, 7)} ${wa.slice(7)}` : wa;
  return (
    <footer className="pie-sitio">
      <div className="grid4">
        <div className="c">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/inmobo-logo-horizontal-oscuro.svg" alt={MARCA} />
          <span style={{ lineHeight: 1.6 }}>{LEMA}</span>
        </div>
        <div className="c"><b>Explorar</b>
          <Link href="/?op=Vender#propiedades">Comprar</Link>
          <Link href="/?op=Rentar#propiedades">Rentar</Link>
          <Link href="/#inversionistas">Invertir</Link>
        </div>
        <div className="c"><b>Propietarios</b>
          <Link href="/vender">Registrar mi propiedad</Link>
          <Link href="/sintonia">Cómo funciona la Sintonía</Link>
        </div>
        <div className="c"><b>Contacto</b>
          {wa.length >= 11 ? <a href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer">WhatsApp {tel}</a> : <Link href="/sintonia">Escríbanos desde la página</Link>}
        </div>
      </div>
      <div className="copy">© {new Date().getFullYear()} {MARCA} · Bienes Raíces Guatemala</div>
    </footer>
  );
}
