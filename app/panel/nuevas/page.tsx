import { TablaNuevas } from '@/components/panel/TablaNuevas';
import { requerirEquipo } from '@/lib/panel/auth';
import { datosPanel } from '@/lib/panel/cache';
import { propiedadNueva } from '@/lib/panel/tipos';

export default async function PanelNuevas() {
  await requerirEquipo();
  const d = await datosPanel();
  return <TablaNuevas propiedades={d.propiedades.filter(propiedadNueva)} />;
}
