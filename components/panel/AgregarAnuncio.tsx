'use client';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { agregarAnuncio } from '@/lib/radar/acciones';

export function AgregarAnuncio({ aviso }: { aviso: (t: string) => void }) {
  const [abierto, setAbierto] = useState(false);
  const [url, setUrl] = useState('');
  const [texto, setTexto] = useState('');
  const [error, setError] = useState('');
  const [pendiente, iniciar] = useTransition();
  const router = useRouter();

  if (!abierto) return <button className="btn" onClick={() => setAbierto(true)}>Agregar anuncio</button>;
  return (
    <div className="box" style={{ marginBottom: 18 }}>
      <h3>Agregar anuncio</h3>
      <div className="sub">Pegue el link y/o el texto del anuncio (útil para Facebook, Instagram, TikTok o grupos de WhatsApp). Claude extrae los datos y los compara con todos los compradores activos. No se copian fotos.</div>
      <label className="lbl">Link del anuncio (opcional)</label>
      <input className="inp" type="url" placeholder="https://…" value={url} onChange={(e) => setUrl(e.target.value)} maxLength={2000} />
      <label className="lbl" style={{ marginTop: 14 }}>Texto del anuncio (opcional si puso el link)</label>
      <textarea className="inp" rows={6} value={texto} onChange={(e) => setTexto(e.target.value)} maxLength={8000} placeholder="Pegue aquí el texto tal como lo recibió" />
      <div className="err" role="alert">{error}</div>
      <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
        <button className="btn ghost" disabled={pendiente} onClick={() => { setAbierto(false); setError(''); }}>Cancelar</button>
        <button className="btn" disabled={pendiente || (!url.trim() && !texto.trim())} onClick={() => {
          setError('');
          iniciar(async () => {
            const r = await agregarAnuncio({ url, texto });
            if (!r.ok) return setError(r.error);
            aviso(r.compradoresEnSintonia ? `Guardado: ${r.compradoresEnSintonia} comprador(es) en sintonía.` : 'Guardado. Ningún comprador activo tiene sintonía por ahora.');
            setUrl(''); setTexto(''); setAbierto(false); router.refresh();
          });
        }}>{pendiente ? 'Leyendo el anuncio…' : 'Guardar y comparar'}</button>
      </div>
    </div>
  );
}
