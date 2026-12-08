import Link from 'next/link';
import { Encabezado } from '@/components/Encabezado';
import { Pie } from '@/components/Pie';

export default function NoEncontrada() {
  return (
    <>
      <Encabezado />
      <div className="wrap">
        <div className="empty">
          <h3>No encontramos esta página</h3>
          <p>Puede que la propiedad ya no esté disponible.</p>
          <Link className="btn" href="/">Ver propiedades</Link>
        </div>
      </div>
      <Pie />
    </>
  );
}
