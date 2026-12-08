import Link from 'next/link';
import { Suspense } from 'react';
import { Anillo } from '@/components/Anillo';
import { Encabezado } from '@/components/Encabezado';
import { Filtros } from '@/components/Filtros';
import { Pie } from '@/components/Pie';
import { Tarjeta } from '@/components/Tarjeta';
import { NotaCambio } from '@/components/Moneda';
import { LEMA } from '@/lib/formato';
import { aMoneda, convertir } from '@/lib/moneda';
import { obtenerTipoCambio } from '@/lib/tipo-cambio';
import { listarPublicas } from '@/lib/propiedades';

export const dynamic = 'force-dynamic';

type Params = Promise<Record<string, string | string[] | undefined>>;

export default async function Catalogo({ searchParams }: { searchParams: Params }) {
  const sp = await searchParams;
  const un = (k: string) => {
    const v = sp[k];
    return (Array.isArray(v) ? v[0] : v) ?? '';
  };
  const f = { op: un('op'), tipo: un('tipo'), zona: un('zona'), dorm: un('dorm'), max: un('max'), mon: un('mon') === 'US$' ? 'US$' as const : 'Q' as const };
  const tc = (await obtenerTipoCambio()).valor;

  let todas: Awaited<ReturnType<typeof listarPublicas>> = [];
  let error = '';
  try {
    todas = await listarPublicas();
  } catch (e) {
    error = e instanceof Error ? e.message : String(e);
  }

  const unicos = (k: 'tipo' | 'zona') =>
    [...new Set(todas.map((p) => p[k]).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es'));

  const lista = todas.filter((p) => {
    if (f.op && p.operacion !== f.op && p.operacion !== 'Cualquiera de las dos') return false;
    if (f.tipo && p.tipo !== f.tipo) return false;
    if (f.zona && p.zona !== f.zona) return false;
    if (f.dorm && (p.dormitorios ?? 0) < Number(f.dorm)) return false;
    // El tope se interpreta en la moneda en que el visitante lo escribió.
    if (f.max && Number(f.max) > 0 && p.precio != null && convertir(p.precio, aMoneda(p.moneda), f.mon, tc) > Number(f.max)) return false;
    return true;
  });

  return (
    <>
      <Encabezado />
      <div className="wrap">
        <section className="hero">
          <div>
            <div className="eyebrow">{LEMA}</div>
            <h1>Casas que encajan con su vida, no solo con su presupuesto.</h1>
            <p className="lead">
              Cuéntenos cómo vive y comparamos su perfil con cada propiedad, la nuestra y las del mercado.
              Solo le mostramos las que tienen alta Sintonía con usted.
            </p>
          </div>
          <div className="sintonia-card">
            <Anillo score={92} size={92} blanco />
            <div>
              <h3>Índice de Sintonía</h3>
              <p>Medimos de 0 a 100 qué tanto encaja cada casa con sus prioridades: ubicación, espacios, seguridad, presupuesto y estilo de vida.</p>
              <Link className="btn" href="/sintonia">Crear mi perfil · 8 min</Link>
            </div>
          </div>
        </section>

        <Suspense fallback={null}>
          <Filtros tipos={unicos('tipo')} zonas={unicos('zona')} />
        </Suspense>

        {error ? (
          <div className="empty">
            <h3>No pudimos cargar las propiedades</h3>
            Intente de nuevo en unos minutos.
          </div>
        ) : (
          <>
            <div className="count-line">
              <h2>{lista.length} {lista.length === 1 ? 'propiedad' : 'propiedades'}</h2>
              <span className="muted">El precio máximo se compara en la moneda elegida arriba</span>
            </div>
            <NotaCambio monedas={[...new Set(lista.map((p) => aMoneda(p.moneda)))]} />
            {lista.length ? (
              <div className="grid">{lista.map((p) => <Tarjeta key={p.id} p={p} />)}</div>
            ) : (
              <div className="empty">
                <h3>No hay propiedades con esos filtros</h3>
                Deje su perfil y le avisamos cuando aparezca una con alta Sintonía.
              </div>
            )}
          </>
        )}
      </div>
      <Pie />
    </>
  );
}
