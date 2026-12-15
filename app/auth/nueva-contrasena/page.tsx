import type { Metadata } from 'next';
import { Encabezado } from '@/components/Encabezado';
import { FormNuevaContrasena } from '@/components/auth/FormNuevaContrasena';
import { usuarioActual } from '@/lib/cuenta/sesion';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Crear contraseña', robots: { index: false, follow: false } };

export default async function NuevaContrasena() {
  const haySesion = !!(await usuarioActual());
  return (
    <>
      <Encabezado />
      <div className="login">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/inmobo-logo-principal.svg" alt="INMOBO" />
        <div className="eyebrow">Equipo INMOBO</div>
        <h2 className="serif" style={{ fontSize: 26, margin: '6px 0 14px' }}>Cree su contraseña</h2>
        <FormNuevaContrasena haySesion={haySesion} />
      </div>
    </>
  );
}
