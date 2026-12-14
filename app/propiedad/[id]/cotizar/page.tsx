import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CotizadorPropiedad } from '@/components/cotizador/CotizadorPropiedad';
import { Encabezado } from '@/components/Encabezado';
import { Pie } from '@/components/Pie';
import { RegistroEvento } from '@/components/RegistroEvento';
import { estadoDesdeParams, proximoMesTexto } from '@/lib/cotizador-estado';
import { opcionesActivas } from '@/lib/financiamiento';
import { opcionesDelTipo } from '@/lib/financiamiento-reglas';
import { obtenerEstudio } from '@/lib/inversion/mercado';
import { obtenerPublica, tituloDe } from '@/lib/propiedades';

export const dynamic = 'force-dynamic';
export const maxDuration = 300; // el estudio de renta corre en segundo plano

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const p = await obtenerPublica(id).catch(() => null);
  return { title: p ? `Cotizar ${tituloDe(p)} en ${p.zona}` : 'Cotizador', robots: { index: false, follow: true } };
}

export default async function PaginaCotizar({ params, searchParams }: Props) {
  const { id } = await params;
  const p = await obtenerPublica(id);
  if (!p || p.operacion === 'Rentar' || !p.precio) notFound();
  const moneda: 'US$' | 'Q' = p.moneda === 'US$' ? 'US$' : 'Q';
  const conNegocio = !!p.m2c && p.m2c > 0;

  const sp = await searchParams;
  const planos: Record<string, string | undefined> = {};
  for (const [k, v] of Object.entries(sp)) planos[k] = Array.isArray(v) ? v[0] : v;

  const opciones = opcionesDelTipo(await opcionesActivas(), p.tipo);
  const inicial = estadoDesdeParams(planos, opciones, moneda, proximoMesTexto(), conNegocio);
  const est = conNegocio ? await obtenerEstudio(id) : null;

  return (
    <>
      <Encabezado />
      <RegistroEvento id={p.id} tipo="cotizacion" />
      <CotizadorPropiedad
        p={{ id: p.id, tipo: p.tipo, zona: p.zona, moneda, precio: p.precio, m2: conNegocio ? p.m2c : null }}
        opciones={opciones}
        mcEnUrl={planos.mc === 'Q' || planos.mc === 'US$'}
        inicial={inicial}
        estudio={{
          estado: est?.estado ?? null, frases: est?.frases ?? [], comparables: est?.comparables.length ?? 0,
          minM2Usd: est?.minM2Usd ?? null, maxM2Usd: est?.maxM2Usd ?? null, medianaM2Usd: est?.medianaM2Usd ?? null,
        }}
      />
      <Pie />
    </>
  );
}
