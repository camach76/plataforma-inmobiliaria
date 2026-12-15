import { ImageResponse } from 'next/og';
import { LEMA } from '@/lib/formato';
import { OG, OG_TAMANO, fotoPortadaDato, logoDato } from '@/lib/og';
import { obtenerPublica } from '@/lib/propiedades';

export const size = OG_TAMANO;
export const contentType = 'image/png';
export const alt = 'Propiedad en INMOBO';

/** Imagen al compartir una propiedad: foto principal y cintillo jade con precio, zona y logo. */
export default async function Imagen({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const p = await obtenerPublica(id).catch(() => null);
  const logo = await logoDato('inmobo-logo-horizontal-oscuro.svg');
  // next/og solo dibuja JPG/PNG: las fotos de ejemplo (SVG) usan la foto de portada de respaldo.
  const foto = p?.fotos.find((u) => /\.(jpe?g|png)(\?|$)/i.test(u));
  const respaldo = foto ? '' : await fotoPortadaDato();
  const precio = p?.precio != null ? `${p.moneda} ${Math.round(p.precio).toLocaleString('en-US')}${p.operacion === 'Rentar' ? ' / mes' : ''}` : 'Consultar precio';

  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', background: OG.jade }}>
        <div style={{ display: 'flex', flex: 1, position: 'relative', background: OG.jade }}>
          {foto ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={foto} width={1200} height={480} alt="" style={{ objectFit: 'cover', width: 1200, height: 480 }} />
          ) : (
            <div style={{ display: 'flex', position: 'relative', width: 1200, height: 480 }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={respaldo} width={1200} height={480} alt="" style={{ objectFit: 'cover', width: 1200, height: 480 }} />
              <div style={{ position: 'absolute', top: 0, left: 0, width: 1200, height: 480, display: 'flex', background: 'rgba(15,61,62,0.7)' }} />
            </div>
          )}
        </div>
        <div style={{ display: 'flex', height: 150, alignItems: 'center', justifyContent: 'space-between', padding: '0 48px', background: OG.jade, borderTop: `6px solid ${OG.champan}` }}>
          <div style={{ display: 'flex', flexDirection: 'column', width: 780, overflow: 'hidden' }}>
            <div style={{ display: 'flex', fontSize: 54, fontWeight: 700, color: '#FFFFFF' }}>{precio}</div>
            <div style={{ display: 'flex', fontSize: 26, color: OG.champan, marginTop: 4, whiteSpace: 'nowrap', overflow: 'hidden' }}>{p ? `${p.tipo} · ${p.zona}` : LEMA}</div>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={logo} width={280} height={78} alt="" style={{ flexShrink: 0 }} />
        </div>
      </div>
    ),
    size,
  );
}
