import { TablaCompradores } from '@/components/panel/TablaCompradores';
import { requerirEquipo } from '@/lib/panel/auth';
import { datosPanel } from '@/lib/panel/cache';
import { datosRadar } from '@/lib/radar/datos';

export default async function PanelCompradores() {
  await requerirEquipo();
  const [d, radar] = await Promise.all([datosPanel(), datosRadar()]);
  return <TablaCompradores compradores={d.compradores} propiedades={d.propiedades} sintonias={d.sintonias} origen={d.origen} radar={radar} />;
}
