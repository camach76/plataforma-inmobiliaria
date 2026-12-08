import type { Metadata } from 'next';
import { Encabezado } from '@/components/Encabezado';
import { Formulario } from '@/components/Formulario';
import { Pie } from '@/components/Pie';

export const maxDuration = 300; // el estudio de renta corre en segundo plano al publicarse
export const metadata: Metadata = { title: 'Venda o rente su propiedad' };

export default function PaginaVender() {
  return (
    <>
      <Encabezado />
      <Formulario tipo="propietario" />
      <Pie />
    </>
  );
}
