import type { Metadata } from 'next';
import { ElegirPropiedad } from '@/components/cotizador/ElegirPropiedad';
import { Encabezado } from '@/components/Encabezado';
import { Pie } from '@/components/Pie';
import { dinero } from '@/lib/formato';
import { listarPublicas, tituloDe } from '@/lib/propiedades';

export const metadata: Metadata = { title: 'Cotizador de compra' };
export const dynamic = 'force-dynamic';

export default async function PaginaCotizador() {
  const todas = await listarPublicas();
  const venta = todas.filter((p) => p.operacion !== 'Rentar' && p.precio);
  return (
    <>
      <Encabezado />
      <main className="wrap" style={{ padding: '40px 28px 60px' }}>
        <div className="eyebrow">Cotizador</div>
        <h1 className="serif" style={{ fontSize: 'clamp(34px,4.5vw,52px)', fontWeight: 500, margin: '8px 0 6px', lineHeight: 1.05 }}>Calcule su compra con financiamiento</h1>
        <p style={{ color: 'var(--ink-2)', maxWidth: 620, margin: '0 0 28px' }}>Elija la propiedad que le interesa. Verá su cuota mensual y, si la quiere como negocio, cuánto le dejaría rentarla.</p>
        {venta.length === 0
          ? <div className="box">Por ahora no hay propiedades en venta publicadas.</div>
          : <ElegirPropiedad opciones={venta.map((p) => ({ id: p.id, texto: `${tituloDe(p)} · ${p.zona} · ${dinero(p.moneda, p.precio)}` }))} />}
      </main>
      <Pie />
    </>
  );
}
