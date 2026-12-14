import { TablaPrecalificaciones } from '@/components/panel/TablaPrecalificaciones';
import { requerirEquipo } from '@/lib/panel/auth';
import { datosPrecalificaciones } from '@/lib/panel/precalificaciones';

export default async function PanelPrecalificaciones() {
  await requerirEquipo();
  const filas = await datosPrecalificaciones().catch(() => null);
  if (!filas) return <div className="empty"><h3>Falta crear la tabla</h3>Corra el archivo supabase/migrations/fase2_cotizador.sql en Supabase.</div>;
  return <TablaPrecalificaciones filas={filas} />;
}
