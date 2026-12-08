import type { Metadata } from 'next';
import { Cotizador } from '@/components/Cotizador';
import { Encabezado } from '@/components/Encabezado';
import { Pie } from '@/components/Pie';
import { estadoDesdeParams, proximoMesTexto } from '@/lib/cotizador-url';

export const metadata: Metadata = { title: 'Cotizador de compra con financiamiento' };
export const dynamic = 'force-dynamic';

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function PaginaCotizador({ searchParams }: Props) {
  const sp = await searchParams;
  const planos: Record<string, string | undefined> = {};
  for (const [k, v] of Object.entries(sp)) planos[k] = Array.isArray(v) ? v[0] : v;
  const inicial = estadoDesdeParams(planos, proximoMesTexto());
  const tipoCambio = Number(process.env.TIPO_CAMBIO) || 7.7;
  return (
    <>
      <Encabezado />
      <Cotizador inicial={inicial} tipoCambio={tipoCambio} />
      <Pie />
    </>
  );
}
