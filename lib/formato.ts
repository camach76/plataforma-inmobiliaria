/** El nombre de la marca. Si la variable trae el nombre viejo (ATRIO o CONSULT-US) o nada, se muestra INMOBO. */
export function nombreDeMarca(valor: string | undefined): string {
  const v = (valor ?? '').trim();
  return !v || /^(atrio|consult[\s_-]*us)$/i.test(v) ? 'INMOBO' : v;
}
export const MARCA = nombreDeMarca(process.env.NEXT_PUBLIC_MARCA);
export const LEMA = 'Tu próximo espacio en Guatemala.';

export function numero(x: number | null | undefined): string {
  return x == null ? '' : Number(x).toLocaleString('en-US', { maximumFractionDigits: 0 });
}

export function dinero(moneda: string, x: number | null): string {
  return x == null ? 'Consultar' : `${moneda} ${numero(x)}`;
}

export function enlaceWhatsApp(texto: string, tel?: string): string {
  const numeroWa = String(tel ?? process.env.NEXT_PUBLIC_WHATSAPP_EMPRESA ?? '').replace(/\D/g, '');
  return `https://wa.me/${numeroWa}?text=${encodeURIComponent(texto)}`;
}

export function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}
