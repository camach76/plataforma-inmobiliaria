'use client';
import Link from 'next/link';
import { useState, useTransition } from 'react';
import { enviarEstudioAlPropietario, regenerarEstudio } from '@/lib/estudio/acciones';
import { useToast } from './Toast';

/** Botones de un estudio: Ver PDF, Editar, Regenerar y Enviar al propietario. */
export function AccionesEstudio({ id, tienePdf, puedeEnviar, estado }: { id: string; tienePdf: boolean; puedeEnviar: boolean; estado: string }) {
  const [toast, aviso] = useToast();
  const [pendiente, iniciar] = useTransition();
  const [ocupado, setOcupado] = useState('');
  const trabajando = pendiente || estado === 'generando';

  function correr(nombre: string, fn: () => Promise<{ ok: boolean; error?: string }>, ok: string) {
    setOcupado(nombre);
    iniciar(async () => {
      const r = await fn();
      aviso(r.ok ? ok : (r.error ?? 'No se pudo.'));
      setOcupado('');
    });
  }

  return (
    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
      {tienePdf && <a className="btn ghost sm" href={`/panel/estudios/${id}/pdf`} target="_blank" rel="noopener noreferrer">Ver PDF</a>}
      <Link className="btn ghost sm" href={`/panel/estudios/${id}`}>Comparables</Link>
      <button className="btn ghost sm" disabled={trabajando} onClick={() => correr('reg', () => regenerarEstudio(id), 'Estudio regenerado')}>
        {ocupado === 'reg' ? 'Regenerando…' : 'Regenerar'}
      </button>
      {puedeEnviar && (
        <button className="btn sm" disabled={trabajando || !tienePdf} onClick={() => correr('env', async () => {
          const r = await enviarEstudioAlPropietario(id);
          return r.ok ? { ok: true } : r;
        }, 'Enviado al propietario')}>
          {ocupado === 'env' ? 'Enviando…' : 'Enviar al propietario'}
        </button>
      )}
      {toast}
    </div>
  );
}
