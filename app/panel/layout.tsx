import type { Metadata } from 'next';
import Link from 'next/link';
import { SelectorMoneda } from '@/components/Moneda';
import { PanelTabs } from '@/components/panel/PanelTabs';
import { MARCA } from '@/lib/formato';
import { requerirEquipo } from '@/lib/panel/auth';
import { datosPanel } from '@/lib/panel/cache';
import { datosRadar } from '@/lib/radar/datos';
import { salir } from '@/lib/panel/sesion-acciones';
import { compradorActivo, propiedadActiva, propiedadNueva } from '@/lib/panel/tipos';
import { contarPrecalPendientes } from '@/lib/panel/precalificaciones';
import { contarSolicitudesNuevas } from '@/lib/panel/solicitudes-exclusivas';
import { contarEstudiosRevision } from '@/lib/estudio/panel';

export const dynamic = 'force-dynamic';
export const maxDuration = 300; // agregar un anuncio o buscar en el mercado puede tardar
export const metadata: Metadata = { title: { absolute: 'Panel · INMOBO' }, robots: { index: false, follow: false } };

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const miembro = await requerirEquipo(); // segunda barrera, además del proxy
  const [d, radar, precalPendientes, exclusivasNuevas, estudiosRevision] = await Promise.all([datosPanel(), datosRadar(), contarPrecalPendientes(), contarSolicitudesNuevas(), contarEstudiosRevision()]);
  const tabs = [
    { href: '/panel', texto: 'Resumen' },
    { href: '/panel/propiedades', texto: `Propiedades · ${d.propiedades.filter(propiedadActiva).length}` },
    { href: '/panel/compradores', texto: `Compradores · ${d.compradores.filter(compradorActivo).length}` },
    { href: '/panel/sintonia', texto: `Sintonía · ${d.sintonias.length}` },
    { href: '/panel/radar', texto: `Radar · ${radar.externas.filter((e) => e.estado === 'Nueva').length} nuevas` },
    { href: '/panel/precalificaciones', texto: `Precalificaciones · ${precalPendientes} pendientes` },
    { href: '/panel/nuevas', texto: `Nuevas propiedades · ${d.propiedades.filter(propiedadNueva).length}` },
    { href: '/panel/exclusivas', texto: `Exclusivas — solicitudes · ${exclusivasNuevas}` },
    { href: '/panel/estudios', texto: `Estudios de mercado · ${estudiosRevision} por revisar` },
    { href: '/panel/financiamiento', texto: 'Financiamiento' },
  ];
  return (
    <>
      <header className="top panel-top">
        <div className="wrap">
          <Link className="brand" href="/panel" aria-label={`${MARCA} · panel`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/inmobo-logo-horizontal-oscuro.svg" alt={MARCA} />
            <span className="panel-tag">Panel</span>
          </Link>
          <nav>
            <SelectorMoneda />
            <span className="hide-m" style={{ fontSize: 13, color: '#D9D4C8' }}>{miembro.nombre}</span>
            <Link className="btn ghost-osc sm hide-m" href="/vender">Registrar propiedad</Link>
            <Link className="btn ghost-osc sm hide-m" href="/sintonia">Registrar comprador</Link>
            <Link className="btn ghost-osc sm hide-m" href="/">Ver catálogo</Link>
            <form action={salir}><button className="btn brass sm">Salir</button></form>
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
