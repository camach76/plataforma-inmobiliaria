import { TablaFinanciamiento } from '@/components/panel/TablaFinanciamiento';
import { opcionesTodas } from '@/lib/financiamiento';
import { requerirEquipo } from '@/lib/panel/auth';

export default async function PanelFinanciamiento() {
  await requerirEquipo();
  const opciones = await opcionesTodas();
  return (
    <>
      <p className="muted" style={{ marginTop: 0, maxWidth: 760 }}>
        Estas son las opciones que ven los clientes en el cotizador. Solo el equipo las puede cambiar. Cada vez que revise una tasa con el banco, anote la fuente y ponga la fecha de verificación.
        Una opción solo aparece si está activa, aplica al tipo de propiedad y tiene tasa en la moneda de la propiedad.
      </p>
      <TablaFinanciamiento opciones={opciones} />
    </>
  );
}
