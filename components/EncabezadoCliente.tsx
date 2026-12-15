'use client';
import Link from 'next/link';
import { useState } from 'react';
import { SelectorMoneda } from '@/components/Moneda';
import { MARCA } from '@/lib/formato';

const Candado = () => (
  <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ marginRight: 6, verticalAlign: '-2px' }}>
    <rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 018 0v3" />
  </svg>
);

const ENLACES = [
  { href: '/?op=Vender#propiedades', texto: 'Comprar' },
  { href: '/?op=Rentar#propiedades', texto: 'Rentar' },
  { href: '/#inversionistas', texto: 'Invertir' },
  { href: '/vender', texto: 'Vender mi propiedad' },
  { href: '/exclusivas', texto: 'Exclusivas', candado: true },
];

/** Barra de arriba. En la portada va transparente sobre la imagen; en las demás páginas, en jade. */
export function EncabezadoCliente({ transparente = false, sesion = false }: { transparente?: boolean; sesion?: boolean }) {
  const cuenta = sesion ? { href: '/mi-cuenta', texto: 'Mi cuenta' } : { href: '/mi-cuenta', texto: 'Entrar' };
  const [abierto, setAbierto] = useState(false);
  return (
    <header className={'top' + (transparente ? ' transparente' : '')}>
      <div className="wrap">
        <Link className="brand" href="/" aria-label={`${MARCA} · inicio`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/inmobo-logo-horizontal-oscuro.svg" alt={MARCA} />
        </Link>
        <nav aria-label="Principal">
          {ENLACES.map((e) => <Link key={e.texto} className="nl" href={e.href}>{e.candado && <Candado />}{e.texto}</Link>)}
          <Link className="nl" href={cuenta.href}>{cuenta.texto}</Link>
          <SelectorMoneda />
          <Link className="cta" href="/sintonia">Encontrar mi Sintonía</Link>
        </nav>
        <div className="moneda-movil"><SelectorMoneda /></div>
        <button type="button" className="menu-btn" aria-label={abierto ? 'Cerrar menú' : 'Abrir menú'} aria-expanded={abierto} onClick={() => setAbierto((a) => !a)}>
          <svg viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            {abierto ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
          </svg>
        </button>
      </div>
      <div className={'menu-movil' + (abierto ? ' abierto' : '')}>
        {ENLACES.map((e) => <Link key={e.texto} href={e.href} onClick={() => setAbierto(false)}>{e.candado && <Candado />}{e.texto}</Link>)}
        <Link href={cuenta.href} onClick={() => setAbierto(false)}>{cuenta.texto}</Link>
        <Link className="cta" href="/sintonia" onClick={() => setAbierto(false)}>Encontrar mi Sintonía</Link>
      </div>
    </header>
  );
}
