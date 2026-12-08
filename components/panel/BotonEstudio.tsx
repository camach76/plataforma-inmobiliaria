'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useTransition } from 'react';
import { actualizarEstudio } from '@/lib/panel/financiamiento-acciones';

export function BotonEstudio({ id, enCurso }: { id: string; enCurso: boolean }) {
  const router = useRouter();
  const [pendiente, iniciar] = useTransition();
  const [pedido, setPedido] = useState(false);
  const [error, setError] = useState('');
  const trabajando = enCurso || pedido;

  // Mientras se hace el estudio, revisa cada pocos segundos si ya terminó.
  useEffect(() => {
    if (!trabajando) return;
    let n = 0;
    const t = setInterval(() => { if (++n > 40) clearInterval(t); else router.refresh(); }, 6000);
    return () => clearInterval(t);
  }, [trabajando, router]);
  useEffect(() => { if (!enCurso) setPedido(false); }, [enCurso]);

  return (
    <>
      <button className="btn" disabled={pendiente || trabajando} onClick={() => iniciar(async () => {
        const r = await actualizarEstudio(id);
        if (r.ok) { setPedido(true); setError(''); setTimeout(() => router.refresh(), 1500); } else setError(r.error);
      })}>{trabajando ? 'Estudiando el mercado…' : 'Actualizar estudio'}</button>
      {error && <span style={{ color: '#b3261e' }}>{error}</span>}
    </>
  );
}
