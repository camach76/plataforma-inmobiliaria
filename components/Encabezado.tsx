import { EncabezadoCliente } from '@/components/EncabezadoCliente';
import { usuarioActual } from '@/lib/cuenta/sesion';

/** Barra de arriba. Sabe si hay sesión para mostrar "Mi cuenta" o "Entrar". */
export async function Encabezado({ transparente = false }: { transparente?: boolean }) {
  const yo = await usuarioActual();
  return <EncabezadoCliente transparente={transparente} sesion={!!yo} />;
}
