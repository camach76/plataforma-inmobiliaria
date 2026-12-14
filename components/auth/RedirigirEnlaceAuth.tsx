'use client';
import { useEffect } from 'react';
import { traeEnlaceDeAuth } from '@/lib/auth/enlace';

/**
 * Las invitaciones de Supabase caen en la portada (Site URL) con la sesión en el "#".
 * Si la dirección trae un enlace de invitación o recuperación, se lleva a /auth/nueva-contrasena sin perderlo.
 */
export function RedirigirEnlaceAuth() {
  useEffect(() => {
    const { pathname, hash, search } = window.location;
    if (pathname !== '/auth/nueva-contrasena' && traeEnlaceDeAuth(hash)) window.location.replace(`/auth/nueva-contrasena${search}${hash}`);
  }, []);
  return null;
}
