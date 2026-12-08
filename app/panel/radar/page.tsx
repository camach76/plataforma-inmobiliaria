import { RadarVista } from '@/components/panel/RadarVista';
import { requerirEquipo } from '@/lib/panel/auth';
import { datosPanel } from '@/lib/panel/cache';
import { datosRadar } from '@/lib/radar/datos';

export default async function PanelRadar() {
  await requerirEquipo();
  const [panel, radar] = await Promise.all([datosPanel(), datosRadar()]);
  return <RadarVista datos={radar} compradores={panel.compradores} />;
}
