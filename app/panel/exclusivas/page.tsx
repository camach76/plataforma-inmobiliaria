import { TablaSolicitudesExclusivas } from '@/components/panel/TablaSolicitudesExclusivas';
import { requerirEquipo } from '@/lib/panel/auth';
import { datosSolicitudesExclusivas } from '@/lib/panel/solicitudes-exclusivas';

export default async function PanelExclusivas() {
  await requerirEquipo();
  const filas = await datosSolicitudesExclusivas().catch(() => null);
  if (!filas) return <div className="empty"><h3>Falta crear la tabla</h3>Corra el archivo supabase/migrations/fase3_cuentas.sql en Supabase.</div>;
  return <TablaSolicitudesExclusivas filas={filas} />;
}
