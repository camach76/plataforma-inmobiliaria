import type { Metadata } from 'next';
import Link from 'next/link';
import { Encabezado } from '@/components/Encabezado';
import { Pie } from '@/components/Pie';
import { SubirFotosPagina } from '@/components/SubirFotosPagina';
import { propiedadConToken } from '@/lib/fotos-servidor';

export const maxDuration = 300; // el estudio de renta corre en segundo plano al publicarse
export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Subir fotos', robots: { index: false, follow: false } };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ t?: string | string[] }> };

export default async function Fotos({ params, searchParams }: Props) {
  const { id } = await params;
  const sp = await searchParams;
  const t = Array.isArray(sp.t) ? sp.t[0] : sp.t;
  const p = t ? await propiedadConToken(id, t) : null;

  return (
    <>
      <Encabezado />
      <div className="upload">
        {p && t ? (
          <>
            <div className="eyebrow">Código {p.id}</div>
            <h1>Fotos de su {p.tipo.toLowerCase() || 'propiedad'}{p.zona ? ` en ${p.zona}` : ''}</h1>
            <p className="muted">Hola{p.nombre ? `, ${p.nombre}` : ''}. Aquí puede agregar fotos a su propiedad. Se reducen automáticamente en su teléfono o computadora antes de subirlas.</p>
            <SubirFotosPagina id={p.id} token={t} yaTiene={p.fotos} privado={p.privado} />
          </>
        ) : (
          <>
            <div className="eyebrow">Link no válido</div>
            <h1>No pudimos abrir esta página</h1>
            <p className="muted">El link de fotos está incompleto o ya no es válido. Revise que lo copió completo, o escríbanos por WhatsApp y le enviamos uno nuevo.</p>
            <Link className="btn" href="/">Ver propiedades</Link>
          </>
        )}
      </div>
      <Pie />
    </>
  );
}
