'use client';
import { useState, useTransition } from 'react';

type Props = {
  actual: string;
  opciones: readonly string[];
  guardar: (estado: string) => Promise<{ ok: true; estado: string } | { ok: false; error: string }>;
  aviso: (texto: string) => void;
};

/** Lista desplegable de estado: guarda en el servidor al cambiar y vuelve atrás si falla. */
export function SelectorEstado({ actual, opciones, guardar, aviso }: Props) {
  const [valor, setValor] = useState(actual);
  const [pendiente, iniciar] = useTransition();
  const lista = opciones.includes(valor) ? opciones : [valor, ...opciones];
  return (
    <select className="st" value={valor} disabled={pendiente} aria-label="Cambiar estado"
      onChange={(e) => {
        const nuevo = e.target.value;
        const anterior = valor;
        setValor(nuevo);
        iniciar(async () => {
          const r = await guardar(nuevo);
          if (r.ok) aviso(`Estado actualizado: ${nuevo}`);
          else { setValor(anterior); aviso(r.error); }
        });
      }}>
      {lista.map((o) => <option key={o}>{o}</option>)}
    </select>
  );
}
