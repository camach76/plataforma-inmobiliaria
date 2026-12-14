'use client';
import { useState, useTransition } from 'react';
import { pedirRecuperacion } from '@/lib/auth/acciones';
import { entrar } from '@/lib/panel/sesion-acciones';

export function FormLogin() {
  const [correo, setCorreo] = useState('');
  const [clave, setClave] = useState('');
  const [error, setError] = useState('');
  const [pendiente, iniciar] = useTransition();
  const [recuperando, setRecuperando] = useState(false);
  const [aviso, setAviso] = useState('');

  function recuperar(e: React.FormEvent) {
    e.preventDefault();
    setError(''); setAviso('');
    iniciar(async () => {
      const r = await pedirRecuperacion(correo);
      if (r.ok) setAviso('Si ese correo es del equipo, le enviamos un enlace para crear una contraseña nueva. Revise también la carpeta de spam.');
      else setError(r.error);
    });
  }

  if (recuperando) {
    return (
      <form onSubmit={recuperar} noValidate>
        <p className="muted" style={{ marginTop: 14 }}>Escriba su correo y le enviamos un enlace para crear una contraseña nueva.</p>
        <input className="inp" style={{ textAlign: 'center', letterSpacing: 0 }} type="email" placeholder="Correo" autoComplete="username"
          value={correo} onChange={(e) => setCorreo(e.target.value)} autoFocus />
        <div className="err" role="alert" style={{ marginTop: 8 }}>{error}</div>
        {aviso && <div className="okbox" role="status" style={{ marginBottom: 10 }}>{aviso}</div>}
        <button className="btn" style={{ width: '100%', justifyContent: 'center', marginTop: 6 }} disabled={pendiente}>{pendiente ? 'Enviando…' : 'Enviarme el enlace'}</button>
        <button type="button" className="btn ghost sm" style={{ marginTop: 10 }} onClick={() => { setRecuperando(false); setError(''); setAviso(''); }}>Volver a entrar</button>
      </form>
    );
  }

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
      <button type="button" className="btn ghost sm" style={{ marginTop: 12, border: 0 }} onClick={() => { setRecuperando(true); setError(''); }}>¿Olvidó su contraseña?</button>
    </form>
  );
}
