import Image from 'next/image';
import Link from 'next/link';
import { Suspense } from 'react';
import { Anillo } from '@/components/Anillo';
import { Buscador } from '@/components/Buscador';
import { BuscadorCuota } from '@/components/BuscadorCuota';
import { Encabezado } from '@/components/Encabezado';
import { EjemploNegocio } from '@/components/EjemploNegocio';
import { Filtros } from '@/components/Filtros';
import { NotaCambio } from '@/components/Moneda';
import { Pie } from '@/components/Pie';
import { Tarjeta } from '@/components/Tarjeta';
import { LEMA } from '@/lib/formato';
import { cuotaAproximada, leerBusquedaCuota, masCercanasArriba, precioEnVenta, precioMaximoDesdeCuota, quePropiedadesAlcanzan } from '@/lib/cuota-maxima';
import { opcionesActivas } from '@/lib/financiamiento';
import { opcionesDelTipo } from '@/lib/financiamiento-reglas';
import { aMoneda, convertir } from '@/lib/moneda';
import { type PropiedadPublica, listarPublicas } from '@/lib/propiedades';
import { conteoSintonia } from '@/lib/sintonia-conteo';
import { obtenerTipoCambio } from '@/lib/tipo-cambio';

export const dynamic = 'force-dynamic';

type Params = Promise<Record<string, string | string[] | undefined>>;

const COLORES_ZONA = ['#A9BDB7', '#B9B09F', '#A8B6C2', '#C4AE95'];
const norm = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

const Visto = () => (
  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1B7A6E" strokeWidth="2.4"><path d="M5 12l5 5L20 7" /></svg>
);

export default async function Portada({ searchParams }: { searchParams: Params }) {
  const sp = await searchParams;
  const un = (k: string) => {
    const v = sp[k];
    return (Array.isArray(v) ? v[0] : v) ?? '';
  };
  const f = { op: un('op'), tipo: un('tipo'), zona: un('zona'), dorm: un('dorm'), max: un('max'), mon: un('mon') === 'US$' ? 'US$' as const : 'Q' as const };
  const opcionesBanco = opcionesDelTipo(await opcionesActivas().catch(() => []), 'Casa');
  const porCuota = leerBusquedaCuota({ cuota: un('cuota'), cmon: un('cmon'), eng: un('eng'), plazo: un('plazo'), banco: un('banco') }, opcionesBanco);
  const catalogo = Boolean(f.op || f.tipo || f.zona || f.dorm || f.max || un('ver') || porCuota);
  const tc = (await obtenerTipoCambio()).valor;
  const conteo = await conteoSintonia();

  let todas: PropiedadPublica[] = [];
  let error = '';
  try {
    todas = await listarPublicas();
  } catch (e) {
    error = e instanceof Error ? e.message : String(e);
  }

  const unicos = (k: 'tipo' | 'zona') =>
    [...new Set(todas.map((p) => p[k]).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es'));

  // Búsqueda por cuota: precio máximo que alcanza y cuota aproximada de cada propiedad (en la moneda de la búsqueda)
  const enMonedaBusqueda = (p: PropiedadPublica) => (porCuota ? precioEnVenta(p, porCuota.moneda, tc) : null);
  const textoCuota = (p: PropiedadPublica) => {
    const precio = enMonedaBusqueda(p);
    return porCuota && precio != null ? `Cuota aprox. ${porCuota.moneda} ${Math.round(cuotaAproximada(precio, porCuota)).toLocaleString('en-US')}/mes` : undefined;
  };
  const precioMax = porCuota ? precioMaximoDesdeCuota(porCuota.cuota, porCuota) : 0;

  // La zona se busca por nombre exacto y, si no hay, por texto parecido ("zona 16", "salvador").
  // Solo propiedades en venta cuyo precio entra en la cuota (las exclusivas nunca llegan a `todas`)
  const alcanzan = new Set(porCuota ? quePropiedadesAlcanzan(todas, precioMax, porCuota.moneda, tc).map((p) => p.id) : []);
  const hayExacta = f.zona ? todas.some((p) => norm(p.zona) === norm(f.zona)) : false;
  const lista = todas.filter((p) => {
    if (porCuota && !alcanzan.has(p.id)) return false;
    if (f.op && p.operacion !== f.op && p.operacion !== 'Cualquiera de las dos') return false;
    if (f.tipo && p.tipo !== f.tipo) return false;
    if (f.zona && !(hayExacta ? norm(p.zona) === norm(f.zona) : norm(p.zona).includes(norm(f.zona)))) return false;
    if (f.dorm && (p.dormitorios ?? 0) < Number(f.dorm)) return false;
    // El tope se interpreta en la moneda en que el visitante lo escribió.
    if (f.max && Number(f.max) > 0 && p.precio != null && convertir(p.precio, aMoneda(p.moneda), f.mon, tc) > Number(f.max)) return false;
    return true;
  });

  const cercanas = porCuota && !lista.length ? masCercanasArriba(todas, precioMax, porCuota.moneda, tc, 3) : [];

  // Destacadas: las publicadas más recientes, con foto primero
  const destacadas = [...todas].sort((a, b) => (Number(b.fotos.length > 0) - Number(a.fotos.length > 0)) || (a.fecha < b.fecha ? 1 : -1)).slice(0, 3);

  // Explore por zona: las 4 zonas con más propiedades publicadas, con la foto de una de ellas
  const porZona = new Map<string, PropiedadPublica[]>();
  for (const p of todas) if (p.zona) porZona.set(p.zona, [...(porZona.get(p.zona) ?? []), p]);
  const zonas = [...porZona.entries()].sort((a, b) => b[1].length - a[1].length).slice(0, 4)
    .map(([zona, ps]) => ({ zona, foto: ps.find((p) => p.fotos.length)?.fotos[0] ?? null }));

  const ejemploNegocio = todas.find((p) => p.operacion !== 'Rentar' && p.precio && p.m2c);

  return (
    <>
      <Encabezado transparente />

      <section className="portada">
        <Image className="portada-foto" src="/portada/portada-volcanes.webp" alt="Volcán de Fuego en erupción junto al Acatenango, Guatemala" width={1600} height={900} priority sizes="100vw" />
        <div className="portada-velo" aria-hidden="true" />
        <div className="portada-velo-inf" aria-hidden="true" />
        <div className="portada-in">
          <span className="etiqueta">{LEMA.replace(/\.$/, '')}</span>
          <h1><span className="solo-pc">La casa que encaja con su vida, no solo con su presupuesto.</span><span className="solo-cel">La casa que encaja con su vida.</span></h1>
          <p className="sub"><span className="solo-pc">Comparamos su forma de vivir con cada propiedad, la nuestra y la del mercado, y le mostramos su índice de Sintonía.</span><span className="solo-cel">Le mostramos qué tanto encaja cada propiedad con su forma de vivir.</span></p>
          <Buscador tipos={unicos('tipo')} />
        </div>
      </section>

      <section className="sec piedra">
        <div className="wrap dos">
          <div className="col">
            <span className="kick">Índice de Sintonía</span>
            <h2>Menos visitas. Solo las casas que de verdad le quedan.</h2>
            <p>En 8 minutos nos cuenta cómo vive: quién vive con usted, a dónde se mueve cada día y qué es indispensable. Medimos de 0 a 100 qué tanto encaja cada propiedad.</p>
            <div className="fila-btn">
              <Link className="btn lg" href="/sintonia">Crear mi perfil</Link>
              <Link className="link-cta" href="/sintonia">Cómo funciona</Link>
            </div>
          </div>
          <div className="card-sint">
            <div className="arriba">
              <Anillo score={92} size={112} />
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <span style={{ fontSize: 13, color: 'var(--inmobo-muted)' }}>Ejemplo de resultado</span>
                <span className="t">Casa en condominio · Zona 16</span>
                <span style={{ fontSize: 15, color: '#3E4F4C' }}>92 de Sintonía con su perfil</span>
              </div>
            </div>
            <div className="lista">
              <div><Visto />4 dormitorios y estudio para trabajar en casa</div>
              <div><Visto />A 18 minutos del colegio a la hora pico</div>
              <div><Visto />Jardín privado y garita las 24 horas</div>
              <div className="no">
                <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#A87B4F" strokeWidth="2.4"><circle cx="12" cy="12" r="8" /></svg>
                Sin piscina, que marcó como deseable
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="sec" id="propiedades" style={{ paddingBottom: 40 }}>
        <div className="wrap">
          {error ? (
            <div className="empty"><h3>No pudimos cargar las propiedades</h3>Intente de nuevo en unos minutos.</div>
          ) : catalogo ? (
            <>
              <div className="encab-sec">
                <div>
                  <span className="kick">Catálogo</span>
                  <h2 className="m">{lista.length} {lista.length === 1 ? 'propiedad' : 'propiedades'}</h2>
                </div>
                <Link className="ver" href="/#propiedades">Ver destacadas</Link>
              </div>
              <Suspense fallback={null}>
                <BuscadorCuota bancos={opcionesBanco} />
                <Filtros tipos={unicos('tipo')} zonas={unicos('zona')} />
              </Suspense>
              <NotaCambio monedas={[...new Set(lista.map((p) => aMoneda(p.moneda)))]} />
              {lista.length ? (
                <div className="grid" style={{ marginTop: 16 }}>{lista.map((p) => <Tarjeta key={p.id} p={p} sintonias={conteo[p.id]} cuota={textoCuota(p)} />)}</div>
              ) : porCuota ? (
                <>
                  <div className="empty">
                    <h3>Con esa cuota no encontramos propiedades</h3>
                    Pruebe con más plazo o más enganche.
                  </div>
                  {cercanas.length > 0 && (
                    <>
                      <h3 style={{ margin: '24px 0 4px' }}>Las más cercanas, un poco por encima de su cuota</h3>
                      <div className="grid" style={{ marginTop: 12 }}>{cercanas.map((p) => <Tarjeta key={p.id} p={p} sintonias={conteo[p.id]} cuota={textoCuota(p)} />)}</div>
                    </>
                  )}
                </>
              ) : (
                <div className="empty">
                  <h3>No hay propiedades con esos filtros</h3>
                  Deje su perfil y le avisamos cuando aparezca una con alta Sintonía.
                </div>
              )}
            </>
          ) : (
            <>
              <div className="encab-sec">
                <div>
                  <span className="kick">Selección</span>
                  <h2 className="m">Propiedades destacadas</h2>
                </div>
                <Link className="ver" href="/?ver=todas#propiedades">Ver todas las propiedades</Link>
              </div>
              <Suspense fallback={null}><BuscadorCuota bancos={opcionesBanco} /></Suspense>
              {destacadas.length ? (
                <div className="grid" style={{ paddingBottom: 0 }}>{destacadas.map((p) => <Tarjeta key={p.id} p={p} sintonias={conteo[p.id]} />)}</div>
              ) : (
                <div className="empty"><h3>Pronto verá aquí nuestras propiedades</h3>Deje su perfil y le avisamos cuando aparezca una con alta Sintonía.</div>
              )}
              <NotaCambio monedas={[...new Set(destacadas.map((p) => aMoneda(p.moneda)))]} />
            </>
          )}
        </div>
      </section>

      {zonas.length > 0 && (
        <section className="sec" style={{ paddingTop: 56 }}>
          <div className="wrap">
            <h2 className="m" style={{ marginBottom: 28 }}>Explore por zona</h2>
            <div className="zonas">
              {zonas.map((z, i) => (
                <Link key={z.zona} className="zona" style={{ ['--zc' as string]: COLORES_ZONA[i % COLORES_ZONA.length] }} href={`/?zona=${encodeURIComponent(z.zona)}#propiedades`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {z.foto && <img src={z.foto} alt="" loading="lazy" />}
                  <div className="pie"><b>{z.zona}</b><span>Ver propiedades</span></div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="sec jade" id="inversionistas">
        <div className="wrap dos">
          <div className="col">
            <span className="kick">Para inversionistas</span>
            <h2>¿Comprar para rentar? Sepa si el negocio se paga solo.</h2>
            <p>En cada propiedad: su cuota con el banco que elija, el mantenimiento, la renta por m² que recomendamos según el mercado de la zona y lo que le queda cada mes.</p>
            <div className="fila-btn">
              <Link className="btn brass lg" href={ejemploNegocio ? `/propiedad/${ejemploNegocio.id}/cotizar?tab=negocio` : '/?op=Vender#propiedades'}>Ver un análisis de ejemplo</Link>
            </div>
          </div>
          <EjemploNegocio />
        </div>
      </section>

      <section className="sec champan">
        <div className="wrap propietario">
          <div>
            <h2>¿Tiene una propiedad de alto valor?</h2>
            <p>La comparamos con los compradores que ya tenemos registrados. Su precio mínimo y su dirección nunca se publican.</p>
          </div>
          <Link className="btn dark lg" href="/vender">Registrar mi propiedad</Link>
        </div>
      </section>

      <Pie />
    </>
  );
}
