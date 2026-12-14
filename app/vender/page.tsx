import type { Metadata } from 'next';
import { Encabezado } from '@/components/Encabezado';
import { Formulario } from '@/components/Formulario';
import { Pie } from '@/components/Pie';
import { googleDisponible } from '@/lib/cuenta/google';
import { usuarioActual } from '@/lib/cuenta/sesion';
import { bancosParaFormulario } from '@/lib/financiamiento';
import { miembroActual } from '@/lib/panel/auth';

export const maxDuration = 300; // el estudio de renta corre en segundo plano al publicarse
export const metadata: Metadata = { title: 'Venda o rente su propiedad' };

export const dynamic = 'force-dynamic';

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function PaginaVender({ searchParams }: Props) {
  const sp = await searchParams;
  const bancos = await bancosParaFormulario().catch(() => []); // si falla, el formulario usa su lista básica
  // El equipo registra propiedades de clientes sin pedirles cuenta. Si Google aún no está activado, se envía sin login.
  const equipo = await miembroActual();
  const disponible = equipo ? false : await googleDisponible();
  const yo = equipo ? null : await usuarioActual();
  const login = Array.isArray(sp.login) ? sp.login[0] : sp.login;
  const acceso = { exigir: disponible && !yo, disponible, correo: yo?.correo ?? null, retorno: login === 'ok' || login === 'error', errorLogin: login === 'error' };
  return (
    <>
      <Encabezado />
      <Formulario tipo="propietario" bancos={bancos} acceso={acceso} />
      <Pie />
    </>
  );
}
