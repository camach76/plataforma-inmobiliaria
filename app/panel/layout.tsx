import type { Metadata } from 'next';
import Link from 'next/link';
import { SelectorMoneda } from '@/components/Moneda';
import { PanelTabs } from '@/components/panel/PanelTabs';
import { MARCA } from '@/lib/formato';
import { requerirEquipo } from '@/lib/panel/auth';
import { datosPanel } from '@/lib/panel/cache';
import { datosRadar } from '@/lib/radar/datos';
import { salir } from '@/lib/panel/sesion-acciones';
import { compradorActivo, propiedadActiva } from '@/lib/panel/tipos';

export const dynamic = 'force-dynamic';
export const maxDuration = 300; // agregar un anuncio o buscar en el mercado puede tardar
export const metadata: Metadata = { title: 'Panel · CONSULT-US', robots: { index: false, follow: false } };

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const miembro = await requerirEquipo(); // segunda barrera, además del proxy
  const [d, radar] = await Promise.all([datosPanel(), datosRadar()]);
  const tabs = [
    { href: '/panel', texto: 'Resumen' },
    { href: '/panel/propiedades', texto: `Propiedades · ${d.propiedades.filter(propiedadActiva).length}` },
    { href: '/panel/compradores', texto: `Compradores · ${d.compradores.filter(compradorActivo).length}` },
    { href: '/panel/sintonia', texto: `Sintonía · ${d.sintonias.length}` },
    { href: '/panel/radar', texto: `Radar · ${radar.externas.filter((e) => e.estado === 'Nueva').length} nuevas` },
    { href: '/panel/financiamiento', texto: 'Financiamiento' },
  ];
  return (
    <>
      <header className="top panel-top">
        <div className="wrap">
          <Link className="brand" href="/panel"><b>{MARCA}</b><span>Panel</span></Link>
          <nav>
            <SelectorMoneda />
            <span className="muted hide-m" style={{ fontSize: 13 }}>{miembro.nombre}</span>
            <Link className="btn ghost sm hide-m" href="/vender">Registrar propiedad</Link>
            <Link className="btn ghost sm hide-m" href="/sintonia">Registrar comprador</Link>
            <Link className="btn ghost sm hide-m" href="/">Ver catálogo</Link>
            <form action={salir}><button className="btn sm">Salir</button></form>
          </nav>
        </div>
      </header>
      <div className="wrap">
        <PanelTabs tabs={tabs} />
        {children}
        <div style={{ height: 60 }} />
      </div>
    </>
  );
}
