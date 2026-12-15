import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AccionesEstudio } from '@/components/panel/AccionesEstudio';
import { EditorComparables } from '@/components/panel/EditorComparables';
import { datosEstudio } from '@/lib/estudio/panel';
import { requerirEquipo } from '@/lib/panel/auth';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

const n = (x: number, d = 0) => x.toLocaleString('en-US', { maximumFractionDigits: d });

export default async function EditarEstudio({ params }: { params: Promise<{ id: string }> }) {
  await requerirEquipo();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const e = await datosEstudio(id);
  if (!e) notFound();
  const r = e.resultados;
  const m = r?.moneda ?? 'US$';

  return (
    <>
      <div className="toolbar"><Link className="btn ghost sm" href="/panel/estudios">← Volver a estudios</Link></div>
      <h2 className="serif" style={{ fontSize: 28, margin: '0 0 4px' }}>Estudio de mercado · {e.titulo}</h2>
      <div className="muted" style={{ marginBottom: 12 }}>Estado: {e.estado}{e.error ? ` · ${e.error}` : ''}</div>
      <AccionesEstudio id={e.id} tienePdf={e.tienePdf} puedeEnviar={!!e.propiedadId && e.tieneCorreoDueno} estado={e.estado} />
      {r && (
        <div className="est-grid">
          <div className="est-kpi"><b>{r.sugerido ? `${m} ${n(r.sugerido.recomendado)}` : '—'}</b><span>Precio sugerido{r.sugerido ? ` (${n(r.sugerido.minimo)} a ${n(r.sugerido.maximo)})` : ''}</span></div>
          <div className="est-kpi"><b>{r.medianaM2 != null ? `${m} ${n(r.medianaM2)}` : '—'}</b><span>Mediana por m²{r.promedioM2 != null ? ` · promedio ${n(r.promedioM2)}` : ''}</span></div>
          <div className="est-kpi"><b>{r.posicionTexto}</b><span>Posición del precio actual</span></div>
          <div className="est-kpi"><b>{r.diasTexto}</b><span>Días publicados (promedio)</span></div>
          <div className="est-kpi"><b>{r.usados}</b><span>{r.propiasUsadas} de INMOBO · {r.webUsadas} de portales · {r.busquedas} búsquedas web</span></div>
        </div>
      )}
      {r?.nota && <div className="box" style={{ marginBottom: 12 }}><b>{r.nota}.</b> Quite o agregue comparables, o corrija a mano antes de enviar.</div>}
      <h3 className="serif" style={{ fontSize: 20 }}>Comparables</h3>
      <EditorComparables id={e.id} moneda={m} comparables={e.comparables} />
    </>
  );
}
