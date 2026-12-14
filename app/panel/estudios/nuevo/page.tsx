import Link from 'next/link';
import { NuevoEstudio, type OpcionPropiedad } from '@/components/panel/NuevoEstudio';
import { requerirEquipo } from '@/lib/panel/auth';
import { supabaseServidor } from '@/lib/supabase/servidor';

export const dynamic = 'force-dynamic';
export const maxDuration = 300; // el estudio a mano hace búsquedas web

export default async function NuevoEstudioPagina() {
  await requerirEquipo();
  // Solo columnas seguras: nada de dirección ni nombre del edificio
  const { data } = await supabaseServidor().from('propiedades')
    .select('id, tipo, zona, operacion, moneda, precio, m2_construccion, visibilidad, estado')
    .in('estado', ['Publicada', 'Esperando fotos']).order('creado', { ascending: false });
  const opciones: OpcionPropiedad[] = (data ?? []).map((p) => ({
    id: p.id, tipo: p.tipo ?? 'Propiedad', zona: p.zona ?? '', operacion: p.operacion ?? '', m2: p.m2_construccion == null ? null : Number(p.m2_construccion),
    precio: p.precio == null ? null : Number(p.precio), moneda: /US/.test(p.moneda ?? '') ? 'US$' : 'Q', exclusiva: p.visibilidad === 'exclusiva',
  }));
  return (
    <>
      <div className="toolbar"><Link className="btn ghost sm" href="/panel/estudios">← Volver a estudios</Link></div>
      <h2 className="serif" style={{ fontSize: 28, margin: '0 0 8px' }}>Nuevo estudio de mercado</h2>
      <NuevoEstudio propiedades={opciones} />
    </>
  );
}
