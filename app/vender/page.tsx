import type { Metadata } from 'next';
import { Encabezado } from '@/components/Encabezado';
import { Formulario } from '@/components/Formulario';
import { Pie } from '@/components/Pie';
import { bancosParaFormulario } from '@/lib/financiamiento';

export const maxDuration = 300; // el estudio de renta corre en segundo plano al publicarse
export const metadata: Metadata = { title: 'Venda o rente su propiedad' };

export const dynamic = 'force-dynamic';

export default async function PaginaVender() {
  const bancos = await bancosParaFormulario().catch(() => []); // si falla, el formulario usa su lista básica
  return (
    <>
      <Encabezado />
      <Formulario tipo="propietario" bancos={bancos} />
      <Pie />
    </>
  );
}
