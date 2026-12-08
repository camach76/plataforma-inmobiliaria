'use client';
import { useState, useTransition } from 'react';
import { entrar } from '@/lib/panel/sesion-acciones';

export function FormLogin() {
  const [correo, setCorreo] = useState('');
  const [clave, setClave] = useState('');
  const [error, setError] = useState('');
  const [pendiente, iniciar] = useTransition();

  function enviar(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    iniciar(async () => {
      const r = await entrar({ correo, clave }); // si entra, el servidor redirige a /panel
      if (r?.error) setError(r.error);
    });
  }

  return (
    <form onSubmit={enviar}>
      <input className="inp" style={{ textAlign: 'center', letterSpacing: 0 }} type="email" placeholder="Correo" autoComplete="username"
        value={correo} onChange={(e) => setCorreo(e.target.value)} required autoFocus />
      <input className="inp" style={{ textAlign: 'center', letterSpacing: 0 }} type="password" placeholder="Contraseña" autoComplete="current-password"
        value={clave} onChange={(e) => setClave(e.target.value)} required />
      <div className="err" role="alert" style={{ marginTop: 8 }}>{error}</div>
      <button className="btn" style={{ width: '100%', justifyContent: 'center', marginTop: 6 }} disabled={pendiente}>
        {pendiente ? 'Entrando…' : 'Entrar'}
      </button>
    </form>
  );
}
