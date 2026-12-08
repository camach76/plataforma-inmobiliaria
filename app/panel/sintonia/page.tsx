import { ListaSintonias } from '@/components/panel/ListaSintonias';
import { requerirEquipo } from '@/lib/panel/auth';
import { datosPanel } from '@/lib/panel/cache';

export default async function PanelSintonia() {
  await requerirEquipo();
  const d = await datosPanel();
  return <ListaSintonias sintonias={d.sintonias} compradores={d.compradores} propiedades={d.propiedades} origen={d.origen} />;
}
