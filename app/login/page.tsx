import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Encabezado } from '@/components/Encabezado';
import { FormLogin } from '@/components/panel/FormLogin';
import { miembroActual } from '@/lib/panel/auth';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Entrada del equipo', robots: { index: false, follow: false } };

export default async function Login() {
  if (await miembroActual()) redirect('/panel');
  return (
    <>
      <Encabezado />
      <div className="login">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/inmobo-logo-principal.svg" alt="INMOBO" />
        <div className="eyebrow">Panel interno</div>
        <h2 className="serif" style={{ fontSize: 26, margin: '6px 0 0' }}>Bienvenido</h2>
        <FormLogin />
      </div>
    </>
  );
}
