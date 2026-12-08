import type { Metadata } from 'next';
import { Cormorant_Garamond, Inter } from 'next/font/google';
import { ProveedorMoneda } from '@/components/Moneda';
import { LEMA, MARCA } from '@/lib/formato';
import { obtenerTipoCambio } from '@/lib/tipo-cambio';
import './globals.css';

const cormorant = Cormorant_Garamond({ subsets: ['latin'], weight: ['500', '600'], style: ['normal', 'italic'], variable: '--font-cormorant' });
const inter = Inter({ subsets: ['latin'], weight: ['400', '500', '600'], variable: '--font-inter' });

export const metadata: Metadata = {
  title: `${MARCA} · Propiedades`,
  description: LEMA,
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const tc = await obtenerTipoCambio();
  return (
    <html lang="es" className={`${cormorant.variable} ${inter.variable}`}>
      <body><ProveedorMoneda tc={tc}>{children}</ProveedorMoneda></body>
    </html>
  );
}
