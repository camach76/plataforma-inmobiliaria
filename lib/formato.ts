export const MARCA = process.env.NEXT_PUBLIC_MARCA || 'CONSULT-US';
export const LEMA = 'Propiedades de alto valor en Guatemala';

export function numero(x: number | null | undefined): string {
  return x == null ? '' : Number(x).toLocaleString('en-US', { maximumFractionDigits: 0 });
}

export function dinero(moneda: string, x: number | null): string {
  return x == null ? 'Consultar' : `${moneda} ${numero(x)}`;
}

export function corto(q: number | null): string {
  if (q == null) return '—';
  if (q >= 1e6) return 'Q ' + (q / 1e6).toFixed(q >= 1e8 ? 0 : 1) + ' M';
  if (q >= 1e3) return 'Q ' + Math.round(q / 1e3) + ' mil';
  return 'Q ' + numero(q);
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
