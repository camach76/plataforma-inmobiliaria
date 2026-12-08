import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Monto, NotaCambio } from '@/components/Moneda';
import { BotonEstudio } from '@/components/panel/BotonEstudio';
import { obtenerEstudio } from '@/lib/inversion/mercado';
import { requerirEquipo } from '@/lib/panel/auth';
import { supabaseServidor } from '@/lib/supabase/servidor';

export const dynamic = 'force-dynamic';

const n = (x: number) => x.toLocaleString('en-US', { maximumFractionDigits: 2 });
const hace = (iso: string) => new Date(iso).toLocaleString('es-GT', { timeZone: 'America/Guatemala', dateStyle: 'medium', timeStyle: 'short' });

export default async function EstudioRenta({ params }: { params: Promise<{ id: string }> }) {
  await requerirEquipo();
  const { id } = await params;
  if (!/^[A-Za-z0-9]{3,20}$/.test(id)) notFound();
  const { data: p } = await supabaseServidor().from('propiedades').select('id, tipo, zona, operacion, m2_construccion').eq('id', id).maybeSingle();
  if (!p) notFound();
  const e = await obtenerEstudio(id);
  const aplica = p.operacion !== 'Rentar' && p.m2_construccion;

  return (
    <>
      <div className="toolbar"><Link className="btn ghost sm" href="/panel/propiedades">← Volver a propiedades</Link></div>
      <h2 className="serif" style={{ fontSize: 30, margin: '0 0 4px' }}>Estudio de renta · {p.tipo} en {p.zona}</h2>
      <div className="muted" style={{ marginBottom: 16 }}>{p.id} · {p.m2_construccion ? `${p.m2_construccion} m² de construcción` : 'sin m² de construcción'}</div>
      {!aplica ? (
        <div className="box">El estudio solo se hace para propiedades en venta que tengan m² de construcción.</div>
      ) : (
        <>
          <div className="toolbar"><BotonEstudio id={id} enCurso={e?.estado === 'en curso'} /></div>
          {!e && <div className="box">Todavía no hay estudio. Se hace solo la primera vez que alguien abre «Como negocio», o con el botón.</div>}
          {e && (
            <>
              <div className="box" style={{ marginBottom: 16 }}>
                <div><b>Estado:</b> {e.estado === 'listo' ? 'Listo' : e.estado === 'en curso' ? 'Estudiando el mercado…' : 'Con error'} · {hace(e.creado)} · {e.busquedas} búsqueda{e.busquedas === 1 ? '' : 's'} web</div>
                {e.error && <div style={{ color: '#A32017', marginTop: 6 }}>{e.error}</div>}
                {e.estado === 'listo' && (
                  <div style={{ marginTop: 8 }}>
                    {e.medianaM2Usd != null
                      ? <>Renta por m²: mínimo <b><Monto moneda="US$" valor={e.minM2Usd!} dec={2} enLinea /></b> · mediana <b><Monto moneda="US$" valor={e.medianaM2Usd} dec={2} enLinea /></b> · máximo <b><Monto moneda="US$" valor={e.maxM2Usd!} dec={2} enLinea /></b> ({e.comparables.length} comparables)</>
                      : 'No se encontraron anuncios comparables.'}
                  </div>
                )}
                {e.frases.map((f, i) => <p key={i} style={{ margin: '8px 0 0' }}>{f}</p>)}
              </div>
              {e.comparables.length > 0 && (
                <><NotaCambio siempre />
                <table className="data">
                  <thead><tr><th>Anuncio</th><th>Fuente</th><th>Renta</th><th>m²</th><th>Renta por m²</th></tr></thead>
                  <tbody>{e.comparables.map((c) => (
                    <tr key={c.url}><td><a href={c.url} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'underline' }}>{c.titulo || c.url}</a></td><td>{c.fuente}</td>
                      <td><Monto moneda={c.moneda === 'Q' ? 'Q' : 'US$'} valor={c.renta} etiqueta="Anuncio" pequeno /></td><td>{n(c.m2)}</td><td><b><Monto moneda="US$" valor={c.rentaM2Usd} dec={2} etiqueta="Equivale a" pequeno /></b></td></tr>
                  ))}</tbody>
                </table></>
              )}
            </>
          )}
        </>
      )}
    </>
  );
}
