import { hash } from '@/lib/formato';

const CASITA = (
  <svg viewBox="0 0 200 120" fill="none" stroke="#1C2321" strokeWidth="1.4">
    <path d="M10 118h180M30 118V62l50-36 50 36v56M130 118V74h40v44M44 118V84h22v34M94 70h24v20H94zM80 26v-14h12v22" />
    <path d="M130 74l20-16 20 16" />
  </svg>
);

/** Foto de la propiedad, o un dibujo de casita si todavía no tiene fotos. */
export function Foto({ id, url, alt }: { id: string; url?: string; alt: string }) {
  if (url) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img loading="lazy" src={url} alt={alt} />;
  }
  return <div className={`ph ph-${hash(id) % 4}`}>{CASITA}</div>;
}
