import type { Metadata } from 'next';
import { Encabezado } from '@/components/Encabezado';
import { Formulario } from '@/components/Formulario';
import { Pie } from '@/components/Pie';

// El Radar corre en segundo plano (after) y puede tardar un par de minutos
export const maxDuration = 300;
export const metadata: Metadata = { title: 'Encuentre su Sintonía' };

export default function PaginaSintonia() {
  return (
    <>
      <Encabezado />
      <Formulario tipo="comprador" />
      <Pie />
    </>
  );
}
