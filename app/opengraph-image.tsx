import { ImageResponse } from 'next/og';
import { LEMA } from '@/lib/formato';
import { OG, OG_TAMANO, logoDato } from '@/lib/og';

export const size = OG_TAMANO;
export const contentType = 'image/png';
export const alt = 'ATRIO · Bienes Raíces Guatemala';

/** Imagen al compartir el sitio (WhatsApp, Facebook): fondo jade, logo oscuro y eslogan. */
export default async function Imagen() {
  const logo = await logoDato('atrio-logo-horizontal-oscuro.svg');
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: OG.jade, color: '#FFFFFF' }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logo} width={760} height={212} alt="" />
        <div style={{ display: 'flex', marginTop: 28, fontSize: 40, color: OG.marfil }}>{LEMA}</div>
        <div style={{ display: 'flex', marginTop: 34, width: 120, height: 6, borderRadius: 3, background: OG.champan }} />
      </div>
    ),
    size,
  );
}
