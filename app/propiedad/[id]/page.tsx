import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { headers } from 'next/headers';
import { Compartir } from '@/components/Compartir';
import { Encabezado } from '@/components/Encabezado';
import { Galeria } from '@/components/Galeria';
import { Pie } from '@/components/Pie';
import { Monto, NotaCambio, PrecioPropiedad } from '@/components/Moneda';
import { enlaceWhatsApp, numero } from '@/lib/formato';
import { aMoneda } from '@/lib/moneda';
import { obtenerPublica, precioTexto, tituloDe } from '@/lib/propiedades';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const p = await obtenerPublica(id).catch(() => null);
  return p ? { title: `${tituloDe(p)} en ${p.zona} · ${process.env.NEXT_PUBLIC_MARCA ?? 'CONSULT-US'}` } : { title: 'Propiedad' };
}

export default async function Ficha({ params }: Props) {
  const { id } = await params;
  const p = await obtenerPublica(id);
  if (!p) notFound();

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

  return (
    <>
      <Encabezado />
      <div className="ficha-top">
        <div className="wrap">
          <Link className="btn ghost sm" href="/">← Volver</Link>
          <span className="muted" style={{ fontSize: 13 }}>Código {p.id}</span>
          <Compartir />
        </div>
      </div>
      <div className="wrap">
        <div className="ficha">
          <div>
            <Galeria id={p.id} fotos={p.fotos} alt={`${p.tipo} en ${p.zona}`} />
            <div className="eyebrow" style={{ marginTop: 22 }}>{p.zona}</div>
            <h1>{tituloDe(p)}</h1>
            {p.operacion !== 'Rentar' && p.precio != null && (
              <div className="cotiza-m">
                <div>
                  <div className="price" style={{ fontSize: 28 }}><PrecioPropiedad moneda={p.moneda} precio={p.precio} operacion={p.operacion} /></div>
                </div>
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
              <div><b>{p.m2c != null ? numero(p.m2c) : '—'}</b><span>m² construcción</span></div>
            </div>
            {p.descripcion && (
              <div className="section"><h3>Lo que dice el propietario</h3><p className="quote">“{p.descripcion}”</p></div>
            )}
            {p.ambientes.length > 0 && (
              <div className="section"><h3>Ambientes</h3>
                <div className="chips">{p.ambientes.map((a) => <span className="chip" key={a}>{a}</span>)}</div></div>
            )}
            {p.amenidades.length > 0 && (
              <div className="section"><h3>Amenidades del condominio</h3>
                <div className="chips">{p.amenidades.map((a) => <span className="chip" key={a}>{a}</span>)}</div></div>
            )}
            <div className="section"><h3>Ficha técnica</h3>
              <table className="tech"><tbody>
                {filas.map(([k, v]) => <tr key={k}><td>{k}</td><td>{v}</td></tr>)}
              </tbody></table>
            </div>
          </div>
          <aside className="side">
            <div className="eyebrow">{p.operacion === 'Rentar' ? 'Renta mensual' : 'Precio'}</div>
            <div className="price" style={{ fontSize: 36, margin: '4px 0 2px' }}><PrecioPropiedad moneda={p.moneda} precio={p.precio} operacion={p.operacion} /></div>
            <NotaCambio monedas={[aMoneda(p.moneda)]} />
            {p.operacion !== 'Rentar' && p.precio != null && (
              <Link className="btn brass cotiza-btn" style={{ marginTop: 18 }} href={`/propiedad/${p.id}/cotizar`}>Calcular mi cuota</Link>
            )}
            <a className="btn" style={{ marginTop: 10 }} target="_blank" rel="noopener noreferrer" href={enlaceWhatsApp(msg)}>Me interesa</a>
            <a className="btn ghost" target="_blank" rel="noopener noreferrer" href={enlaceWhatsApp(visita)}>Agendar visita</a>
            <Link className="btn brass" href="/sintonia">Conocer mi Sintonía</Link>
            <div className="note">La dirección exacta se comparte al confirmar la visita. Las visitas se coordinan con compradores precalificados.</div>
          </aside>
        </div>
      </div>
      <Pie />
    </>
  );
}
