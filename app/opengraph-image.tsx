import { ImageResponse } from 'next/og';
import { LEMA } from '@/lib/formato';
import { OG, OG_TAMANO, fotoPortadaDato, logoDato } from '@/lib/og';

export const size = OG_TAMANO;
export const contentType = 'image/png';
export const alt = 'INMOBO · Bienes Raíces Guatemala';

/** Imagen al compartir el sitio (WhatsApp, Facebook): fondo jade, logo oscuro y eslogan. */
export default async function Imagen() {
  const foto = await fotoPortadaDato();
  const logo = await logoDato('inmobo-logo-horizontal-oscuro.svg');
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', position: 'relative', background: OG.jade, color: '#FFFFFF' }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={foto} width={1200} height={630} alt="" style={{ position: 'absolute', top: 0, left: 0, width: 1200, height: 630, objectFit: 'cover' }} />
        <div style={{ position: 'absolute', top: 0, left: 0, width: 1200, height: 630, display: 'flex', background: 'linear-gradient(180deg, rgba(15,61,62,0.72) 0%, rgba(15,61,62,0.86) 100%)' }} />
        <div style={{ position: 'relative', width: 1200, height: 630, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logo} width={760} height={212} alt="" />
        <div style={{ display: 'flex', marginTop: 28, fontSize: 40, color: OG.marfil }}>{LEMA}</div>
        <div style={{ display: 'flex', marginTop: 34, width: 120, height: 6, borderRadius: 3, background: OG.champan }} />
        </div>
      </div>
    ),
    size,
  );
}
