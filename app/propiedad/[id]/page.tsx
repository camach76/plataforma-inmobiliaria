import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { headers } from 'next/headers';
import { Anillo } from '@/components/Anillo';
import { Compartir } from '@/components/Compartir';
import { Encabezado } from '@/components/Encabezado';
import { Galeria } from '@/components/Galeria';
import { Pie } from '@/components/Pie';
import { Monto, NotaCambio, PrecioPropiedad } from '@/components/Moneda';
import { enlaceWhatsApp, numero } from '@/lib/formato';
import { aMoneda } from '@/lib/moneda';
import { conteoSintonia } from '@/lib/sintonia-conteo';
import { obtenerPublica, precioTexto, tituloDe } from '@/lib/propiedades';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const p = await obtenerPublica(id).catch(() => null);
  return p ? { title: `${tituloDe(p)} en ${p.zona}` } : { title: 'Propiedad' };
}

export default async function Ficha({ params }: Props) {
  const { id } = await params;
  const p = await obtenerPublica(id);
  if (!p) notFound();
  const conteo = await conteoSintonia();

  const h = await headers();
  const host = h.get('x-forwarded-host') ?? h.get('host');
  const proto = h.get('x-forwarded-proto') ?? 'http';
  const link = host ? `${proto}://${host}/propiedad/${p.id}` : '';
  const msg = `Hola, me interesa la propiedad ${p.id}: ${tituloDe(p)} en ${p.zona} (${precioTexto(p)}). ${link}`.trim();
  const visita = `Hola, quiero agendar una visita a la propiedad ${p.id}. ${link}`.trim();

  const tech: [string, React.ReactNode][] = [
    ['Operación', p.operacion === 'Rentar' ? 'Renta' : p.operacion === 'Vender' ? 'Venta' : 'Venta o renta'],
    ['Metros de construcción', p.m2c != null ? `${numero(p.m2c)} m²` : ''],
    ['Metros de terreno', p.m2t != null ? `${numero(p.m2t)} m²` : ''],
    ['Niveles', p.niveles != null ? String(p.niveles) : ''],
    ['Año de construcción o remodelación', p.anio != null ? String(p.anio) : ''],
    ['Estado', p.estadoProp],
    ['Medios baños', p.mediosBanos != null ? String(p.mediosBanos) : ''],
    ['Amueblada', p.amueblada],
    ['Seguridad', p.seguridad],
    ['Cuota de mantenimiento', p.cuota != null ? <Monto moneda={aMoneda(p.moneda)} valor={p.cuota} sufijo=" / mes" etiqueta="Cuota" /> : ''],
    ['Mascotas', p.operacion === 'Rentar' ? p.mascotas : ''],
  ];
  const filas = tech.filter(([, v]) => v !== '');

  const enVenta = p.operacion !== 'Rentar' && p.precio != null;
  const operacionTxt = p.operacion === 'Rentar' ? 'En renta' : p.operacion === 'Vender' ? 'En venta' : 'En venta o renta';
  const ubicacion = [p.condominio, p.zona].filter(Boolean).join(' · ');
  const m2 = p.m2c && p.precio ? p.precio / p.m2c : null;

  return (
    <>
      <Encabezado />
      <div className="wrap">
        <div className="ficha-top">
          <div className="wrap" style={{ padding: 0 }}>
            <nav className="migas" aria-label="Ruta">
              <Link href="/">Inicio</Link><span>/</span>
              <Link href={`/?zona=${encodeURIComponent(p.zona)}#propiedades`}>{p.zona}</Link><span>/</span>
              <span>Código {p.id}</span>
            </nav>
            <Compartir />
          </div>
        </div>
        <Galeria id={p.id} fotos={p.fotos} alt={`${p.tipo} en ${p.zona}`} />
        <div className="ficha">
          <div className="izq">
            <div>
              <div className="tags">
                <span className="tag">{operacionTxt}</span>
                {p.esEjemplo && <span className="tag osc">Ejemplo</span>}
                {(conteo[p.id] ?? 0) >= 2 && <span className="tag osc">{conteo[p.id]} compradores en sintonía</span>}
              </div>
              <h1>{tituloDe(p)}</h1>
              <div className="ubic">{ubicacion}</div>
            </div>
            {enVenta && (
              <div className="cotiza-m">
                <div className="price" style={{ fontSize: 28 }}><PrecioPropiedad moneda={p.moneda} precio={p.precio} operacion={p.operacion} /></div>
                <Link className="btn brass" href={`/propiedad/${p.id}/cotizar`}>Calcular mi cuota</Link>
              </div>
            )}
            {p.esEjemplo && (
              <div className="aviso-ej">Propiedad de ejemplo: los datos y las fotos son de muestra y no corresponden a una propiedad real.</div>
            )}
            <div className="keyfacts">
              <div><b>{p.dormitorios ?? '—'}</b><span>Dormitorios</span></div>
              <div><b>{p.banos ?? '—'}</b><span>Baños</span></div>
              <div><b>{p.parqueos ?? '—'}</b><span>Parqueos</span></div>
              <div><b>{p.m2c != null ? `${numero(p.m2c)} m²` : '—'}</b><span>Construcción</span></div>
            </div>
            {p.descripcion && (
              <blockquote className="quote"><span className="kick">Lo que dice el propietario</span>“{p.descripcion}”</blockquote>
            )}
            {(p.ambientes.length > 0 || p.amenidades.length > 0) && (
              <div className="section"><h3>Ambientes y amenidades</h3>
                <div className="chips">{[...p.ambientes, ...p.amenidades].map((a) => <span className="chip" key={a}>{a}</span>)}</div></div>
            )}
            <div className="section"><h3>Ficha técnica</h3>
              <table className="tech"><tbody>
                {filas.map(([k, v]) => <tr key={k}><td>{k}</td><td>{v}</td></tr>)}
              </tbody></table>
            </div>
          </div>
          <aside className="side">
            <span className="eyebrow" style={{ textTransform: 'none', letterSpacing: 0, fontSize: 13 }}>{p.operacion === 'Rentar' ? 'Renta mensual' : 'Precio'}</span>
            <div className="price"><PrecioPropiedad moneda={p.moneda} precio={p.precio} operacion={p.operacion} /></div>
            {m2 != null && p.operacion !== 'Rentar' && (
              <div className="porm2"><Monto moneda={aMoneda(p.moneda)} valor={m2} etiqueta="Por m²" enLinea /> por m²</div>
            )}
            <a className="btn" target="_blank" rel="noopener noreferrer" href={enlaceWhatsApp(msg)}>Me interesa</a>
            <a className="btn ghost" target="_blank" rel="noopener noreferrer" href={enlaceWhatsApp(visita)}>Agendar visita</a>
            {enVenta && <Link className="btn brass" href={`/propiedad/${p.id}/cotizar`}>Calcular mi cuota</Link>}
            <div className="encaja">
              <Anillo score={0} size={54} signo="?" />
              <div><b>¿Qué tanto encaja con usted?</b><Link href="/sintonia">Conocer mi Sintonía</Link></div>
            </div>
            <p className="note">La dirección exacta se comparte al confirmar la visita.</p>
            <NotaCambio monedas={[aMoneda(p.moneda)]} />
          </aside>
        </div>
      </div>
      <Pie />
    </>
  );
}
