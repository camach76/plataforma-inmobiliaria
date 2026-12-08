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
        <div className="eyebrow">Panel interno</div>
        <h2 className="serif" style={{ fontWeight: 500, fontSize: 30, margin: '6px 0 0' }}>Bienvenido</h2>
        <FormLogin />
      </div>
    </>
  );
}
