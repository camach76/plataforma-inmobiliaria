import type { NextConfig } from 'next';

const config: NextConfig = {
  // La librería que arma los PDF se carga tal cual en el servidor (no se empaqueta)
  serverExternalPackages: ['@react-pdf/renderer'],
  // Las fotos viven en Supabase Storage; se muestran con <img> normal.
  poweredByHeader: false,
  async redirects() {
    // El cotizador general ya no existe: solo se abre desde cada propiedad.
    return [{ source: '/cotizador', destination: '/', permanent: true }];
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
      // El panel y el login no deben quedar guardados en cachés ni buscadores.
      {
        source: '/(panel|login)/:path*',
        headers: [
          { key: 'Cache-Control', value: 'no-store' },
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
        ],
      },
    ];
  },
};

export default config;
