'use client';
import { useState } from 'react';

/** Botón "Ver datos" que muestra la tabla con los números de una gráfica. */
export function VerDatos({ encabezados, filas }: { encabezados: string[]; filas: (string | number)[][] }) {
  const [abierto, setAbierto] = useState(false);
  return (
    <>
      <button className="datatoggle" onClick={() => setAbierto(!abierto)}>{abierto ? 'Ocultar datos' : 'Ver datos'}</button>
      {abierto && (
        <table className="mini">
          <thead><tr>{encabezados.map((e) => <th key={e}>{e}</th>)}</tr></thead>
          <tbody>{filas.map((f, i) => <tr key={i}>{f.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody>
        </table>
      )}
    </>
  );
}
