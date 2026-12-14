import Link from 'next/link';
import { AccionesEstudio } from '@/components/panel/AccionesEstudio';
import { datosEstudios } from '@/lib/estudio/panel';
import { requerirEquipo } from '@/lib/panel/auth';
import { hace } from '@/lib/panel/texto';

export const dynamic = 'force-dynamic';
export const maxDuration = 300; // regenerar un estudio hace búsquedas web

const ETIQUETA: Record<string, string> = {
  pendiente: 'Pendiente', generando: 'Generando…', listo: 'Listo', revision: 'En revisión', enviado: 'Enviado', error: 'Con error',
};
const n = (x: number) => x.toLocaleString('en-US', { maximumFractionDigits: 0 });

export default async function PanelEstudios() {
  await requerirEquipo();
  const filas = await datosEstudios();
  if (!filas) return <div className="empty"><h3>Falta crear la tabla</h3>Corra el archivo supabase/migrations/fase4_estudios.sql en Supabase.</div>;
  const revision = filas.filter((f) => f.estado === 'revision');
  const resto = filas.filter((f) => f.estado !== 'revision');

  const tabla = (lista: typeof filas) => (
    <div className="cz-scroll">
      <table className="data">
        <thead><tr><th>Propiedad</th><th>Estado</th><th>Precio sugerido</th><th>Fecha</th><th></th></tr></thead>
        <tbody>
          {lista.map((f) => (
            <tr key={f.id}>
              <td><b>{f.titulo}</b><div className="muted" style={{ fontSize: 12.5 }}>{f.propiedadId ?? 'sin código'} · {f.creadoPor === 'auto' ? 'automático' : 'hecho por el equipo'}</div></td>
              <td>
                {ETIQUETA[f.estado] ?? f.estado}
                {f.enviadoA && <div className="muted" style={{ fontSize: 12.5 }}>a {f.enviadoA}</div>}
                {f.error && <div style={{ fontSize: 12.5, color: f.estado === 'error' ? '#A32017' : 'var(--warn)' }}>{f.error}</div>}
              </td>
              <td>{f.resultados?.sugerido ? `${f.resultados.moneda} ${n(f.resultados.sugerido.recomendado)}` : '—'}
                <div className="muted" style={{ fontSize: 12.5 }}>{f.resultados ? `${f.resultados.usados} comparables` : ''}</div></td>
              <td>{hace(f.actualizado)}</td>
              <td><AccionesEstudio id={f.id} tienePdf={f.tienePdf} puedeEnviar={!!f.propiedadId && f.tieneCorreoDueno} estado={f.estado} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  return (
    <>
      <div className="toolbar">
        <Link className="btn" href="/panel/estudios/nuevo">Nuevo estudio</Link>
        <span className="muted" style={{ marginLeft: 'auto', fontSize: 13 }}>{filas.length} estudios</span>
      </div>
      <h3 className="serif" style={{ fontSize: 20 }}>Por revisar ({revision.length})</h3>
      {revision.length ? tabla(revision) : <div className="muted" style={{ marginBottom: 16 }}>No hay estudios esperando revisión.</div>}
      <h3 className="serif" style={{ fontSize: 20, marginTop: 24 }}>Todos los demás</h3>
      {resto.length ? tabla(resto) : <div className="muted">Todavía no hay más estudios.</div>}
    </>
  );
}
