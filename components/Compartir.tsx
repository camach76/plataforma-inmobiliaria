'use client';
import { useState } from 'react';

export function Compartir() {
  const [msg, setMsg] = useState('Compartir');
  return (
    <button className="btn ghost sm" style={{ marginLeft: 'auto' }} onClick={async () => {
      try { await navigator.clipboard.writeText(location.href); setMsg('Link copiado'); }
      catch { window.prompt('Copie el link:', location.href); }
      setTimeout(() => setMsg('Compartir'), 2000);
    }}>{msg}</button>
  );
}
