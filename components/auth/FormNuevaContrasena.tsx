'use client';
import Link from 'next/link';
import { useEffect, useRef, useState, useTransition } from 'react';
import { canjearEnlace, definirContrasena } from '@/lib/auth/acciones';
import { MIN_CONTRASENA, leerEnlace, revisarContrasenas } from '@/lib/auth/enlace';

type Fase = 'abriendo' | 'formulario' | 'error';

/** Procesa el enlace de invitación o recuperación y pide la contraseña dos veces. */
export function FormNuevaContrasena({ haySesion }: { haySesion: boolean }) {
  const [fase, setFase] = useState<Fase>('abriendo');
  const [correo, setCorreo] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [a, setA] = useState('');
  const [b, setB] = useState('');
  const [error, setError] = useState('');
  const [pendiente, iniciar] = useTransition();
  const hecho = useRef(false);

  useEffect(() => {
    if (hecho.current) return; // el enlace se usa una sola vez
    hecho.current = true;
    const enlace = leerEnlace(window.location.search, window.location.hash);
    // Se limpia la dirección: la sesión no debe quedar a la vista ni en el historial
    window.history.replaceState(null, '', window.location.pathname);
    if (enlace.via === 'ninguno') {
      if (haySesion) setFase('formulario');
      else { setMensaje('Abra el enlace que le llegó al correo, o pida uno nuevo con «¿Olvidó su contraseña?».'); setFase('error'); }
      return;
    }
    if (enlace.via === 'error') { setMensaje(enlace.mensaje); setFase('error'); return; }
    void canjearEnlace(enlace).then((r) => {
      if (r.ok) { setCorreo(r.correo); setFase('formulario'); } else { setMensaje(r.error); setFase('error'); }
    });
  }, [haySesion]);

  function enviar(e: React.FormEvent) {
    e.preventDefault();
    const problema = revisarContrasenas(a, b);
    if (problema) { setError(problema); return; }
    setError('');
    iniciar(async () => {
      const r = await definirContrasena(a, b); // si sale bien, el servidor manda a /panel
      if (r?.error) setError(r.error);
    });
  }

  if (fase === 'abriendo') return <p className="muted" role="status">Abriendo su enlace…</p>;
  if (fase === 'error') {
    return (
      <>
        <div className="err" role="alert" style={{ minHeight: 0, fontSize: 14, marginBottom: 16 }}>{mensaje}</div>
        <Link className="btn" href="/login">Ir a la entrada del equipo</Link>
      </>
    );
  }
  return (
    <form onSubmit={enviar} noValidate>
      {correo && <p className="muted" style={{ marginTop: 0 }}>Cuenta: <b>{correo}</b></p>}
      <input className="inp" style={{ textAlign: 'center', letterSpacing: 0 }} type="password" placeholder="Contraseña nueva" autoComplete="new-password"
        value={a} onChange={(e) => setA(e.target.value)} minLength={MIN_CONTRASENA} aria-label="Contraseña nueva" autoFocus />
      <input className="inp" style={{ textAlign: 'center', letterSpacing: 0 }} type="password" placeholder="Repita la contraseña" autoComplete="new-password"
        value={b} onChange={(e) => setB(e.target.value)} aria-label="Repita la contraseña" />
      <div className="muted" style={{ fontSize: 12.5, marginTop: 6 }}>Mínimo {MIN_CONTRASENA} caracteres.</div>
      <div className="err" role="alert" style={{ marginTop: 8 }}>{error}</div>
      <button className="btn" style={{ width: '100%', justifyContent: 'center', marginTop: 6 }} disabled={pendiente}>
        {pendiente ? 'Guardando…' : 'Guardar contraseña y entrar'}
      </button>
    </form>
  );
}
