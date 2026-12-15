import type { Metadata } from 'next';
import { Inter, Plus_Jakarta_Sans } from 'next/font/google';
import { ProveedorMoneda } from '@/components/Moneda';
import { RedirigirEnlaceAuth } from '@/components/auth/RedirigirEnlaceAuth';
import { LEMA, MARCA } from '@/lib/formato';
import { obtenerTipoCambio } from '@/lib/tipo-cambio';
import './globals.css';

// Títulos y precios: Plus Jakarta Sans. Texto, filtros y fichas: Inter.
const jakarta = Plus_Jakarta_Sans({ subsets: ['latin'], weight: ['600', '700'], variable: '--font-jakarta' });
const inter = Inter({ subsets: ['latin'], weight: ['400', '500', '600'], variable: '--font-inter' });

const sitio = process.env.NEXT_PUBLIC_SITE_URL
  || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3000');

export const metadata: Metadata = {
  metadataBase: new URL(sitio),
  title: { default: `${MARCA} · Bienes Raíces Guatemala`, template: `%s · ${MARCA}` },
  description: LEMA,
  icons: {
    icon: [{ url: '/icon.svg', type: 'image/svg+xml' }, { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' }, { url: '/favicon-16x16.png', sizes: '16x16', type: 'image/png' }],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  openGraph: { title: `${MARCA} · Bienes Raíces Guatemala`, description: LEMA, siteName: MARCA, locale: 'es_GT', type: 'website' },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const tc = await obtenerTipoCambio();
  return (
    <html lang="es" className={`${jakarta.variable} ${inter.variable}`}>
      <body><RedirigirEnlaceAuth /><ProveedorMoneda tc={tc}>{children}</ProveedorMoneda></body>
    </html>
  );
}
