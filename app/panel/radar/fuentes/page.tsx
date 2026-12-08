import Link from 'next/link';
import { TablaFuentes } from '@/components/panel/TablaFuentes';
import { requerirEquipo } from '@/lib/panel/auth';
import { datosRadar } from '@/lib/radar/datos';

export default async function FuentesRadar() {
  const m = await requerirEquipo();
  const radar = await datosRadar();
  return (
    <>
      <div className="toolbar"><Link className="btn ghost sm" href="/panel/radar">← Volver al Radar</Link></div>
      <TablaFuentes fuentes={radar.fuentes} esAdmin={m.rol === 'admin'} />
    </>
  );
}
