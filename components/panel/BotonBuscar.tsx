'use client';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { buscarEnMercado } from '@/lib/radar/acciones';

/** "Buscar en el mercado": lanza el Radar para un comprador (en segundo plano). */
export function BotonBuscar({ compradorId, aviso, pequeno = true }: { compradorId: string; aviso: (t: string) => void; pequeno?: boolean }) {
  const [pendiente, iniciar] = useTransition();
  const [enviado, setEnviado] = useState(false);
  const router = useRouter();
  return (
    <button className={`btn ghost${pequeno ? ' sm' : ''}`} disabled={pendiente || enviado}
      onClick={() => iniciar(async () => {
        const r = await buscarEnMercado(compradorId);
        if (r.ok) { setEnviado(true); aviso('Buscando en el mercado… tarda uno o dos minutos. Los resultados aparecen en Radar.'); router.refresh(); }
        else aviso(r.error);
      })}>
      {pendiente ? 'Iniciando…' : enviado ? 'Buscando…' : 'Buscar en el mercado'}
    </button>
  );
}
