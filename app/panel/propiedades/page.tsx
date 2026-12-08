import { TablaPropiedades } from '@/components/panel/TablaPropiedades';
import { requerirEquipo } from '@/lib/panel/auth';
import { datosPanel } from '@/lib/panel/cache';

export default async function PanelPropiedades() {
  await requerirEquipo();
  const d = await datosPanel();
  return <TablaPropiedades propiedades={d.propiedades} compradores={d.compradores} sintonias={d.sintonias} origen={d.origen} />;
}
