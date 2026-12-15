'use client';
import { useCallback, useState } from 'react';
import { Modal } from '@/components/Modal';
import { registrarEvento } from '@/lib/cuenta/eventos';
import { registrarPrecalificacion } from '@/lib/precalificacion-acciones';
import { conComas, esCorreoValido, numeroDeTexto, soloDigitos } from '@/lib/campos';
import { enlaceWhatsApp } from '@/lib/formato';
import { TEXTO_AUTORIZO, normalizarNit } from '@/lib/precalificacion';

const MENSAJE_FINAL = 'Ekaterina le contactará con el resultado de su precalificación';
const LLAVE_RESPUESTA = 'inmobo-precal';
const LLAVE_RESPUESTA_VIEJA = 'atrio-precal'; // nombres de antes del cambio de marca: se leen si no hay nuevos
const LLAVE_BANCO_VIEJA = 'atrio-banco';
const LLAVE_BANCO = 'inmobo-banco'; // el banco que eligió en el cotizador

const leer = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const guardar = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* sin almacenamiento */ } };

/* ------------------------------------------------------------------ */
/* Formulario de precalificación                                       */
/* ------------------------------------------------------------------ */
function FormPrecal({ propiedadId, banco, alTerminar }: { propiedadId: string; banco: string; alTerminar: () => void }) {
  const [v, setV] = useState({ nombre: '', nit: '', ingresos: '', tel: '', correo: '' });
  const [moneda, setMoneda] = useState<'Quetzales (Q)' | 'Dólares (US$)'>('Quetzales (Q)');
  const [autoriza, setAutoriza] = useState(false);
  const [malos, setMalos] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  const poner = (k: keyof typeof v, x: string) => { setV((a) => ({ ...a, [k]: x })); setMalos((m) => m.filter((y) => y !== k)); };

  async function enviar(ev: React.FormEvent) {
    ev.preventDefault();
    const ingresos = numeroDeTexto(v.ingresos);
    const malosAhora = [
      v.nombre.trim().length < 3 && 'nombre',
      !normalizarNit(v.nit) && 'nit',
      !(ingresos && ingresos > 0) && 'ingresos',
      soloDigitos(v.tel).length !== 8 && 'tel',
      !esCorreoValido(v.correo) && 'correo',
      !autoriza && 'autoriza',
    ].filter(Boolean) as string[];
    setMalos(malosAhora);
    if (malosAhora.length) {
      setError(malosAhora[0] === 'autoriza' ? 'Marque la autorización para poder continuar.' : malosAhora[0] === 'tel' ? 'El teléfono debe tener 8 dígitos (sin el +502).' : malosAhora[0] === 'correo' ? 'Escriba un correo válido, por ejemplo nombre@correo.com.' : malosAhora[0] === 'nit' ? 'Escriba su NIT, por ejemplo 1234567-8.' : 'Revise los campos marcados.');
      return;
    }
    setEnviando(true);
    setError('');
    try {
      const r = await registrarPrecalificacion({
        propiedadId, banco, nombre: v.nombre, nit: v.nit, ingresos, monedaIngresos: moneda, telefono: soloDigitos(v.tel), correo: v.correo, autoriza: true,
      });
      if (r.ok) alTerminar();
      else { setError(r.error); if (r.campos?.length) setMalos(r.campos); }
    } catch {
      setError('No pudimos enviar su solicitud. Revise su conexión e intente de nuevo.');
    }
    setEnviando(false);
  }

  return (
    <form onSubmit={enviar} noValidate>
      <p className="muted" style={{ marginTop: 0 }}>Es solo una precalificación: el banco le dirá hasta cuánto podría prestarle. No es un crédito aprobado.</p>
      <div className="nota" style={{ marginBottom: 14 }}>Banco: <b>{banco}</b></div>
      <div className="fields">
        <div className={'field full' + (malos.includes('nombre') ? ' bad' : '')}>
          <label className="lbl" htmlFor="pc-nombre">Nombre completo <span className="req">*</span></label>
          <input id="pc-nombre" className="inp" autoComplete="name" maxLength={120} value={v.nombre} onChange={(e) => poner('nombre', e.target.value)} />
        </div>
        <div className={'field full' + (malos.includes('nit') ? ' bad' : '')}>
          <label className="lbl" htmlFor="pc-nit">NIT <span className="req">*</span></label>
          <input id="pc-nit" className="inp" inputMode="text" autoComplete="off" maxLength={20} placeholder="1234567-8" value={v.nit} onChange={(e) => poner('nit', e.target.value)} />
        </div>
        <div className={'field full' + (malos.includes('ingresos') ? ' bad' : '')}>
          <label className="lbl" htmlFor="pc-ingresos">Ingresos mensuales <span className="req">*</span></label>
          <div className="money">
            <div className="money-pick" role="group" aria-label="Moneda de sus ingresos">
              {(['Q', 'US$'] as const).map((m) => {
                const val = m === 'Q' ? 'Quetzales (Q)' : 'Dólares (US$)';
                return <button type="button" key={m} className={moneda === val ? 'on' : ''} aria-pressed={moneda === val} onClick={() => setMoneda(val)}>{m}</button>;
              })}
            </div>
            <input id="pc-ingresos" className="inp" inputMode="decimal" autoComplete="off" maxLength={20} placeholder="0" value={v.ingresos} onChange={(e) => poner('ingresos', conComas(e.target.value))} />
          </div>
        </div>
        <div className={'field full' + (malos.includes('tel') ? ' bad' : '')}>
          <label className="lbl" htmlFor="pc-tel">WhatsApp <span className="req">*</span></label>
          <div className="tel8">
            <span className="pref" aria-hidden="true">+502</span>
            <input id="pc-tel" className="inp" type="tel" inputMode="numeric" autoComplete="tel-national" maxLength={8} placeholder="55551234" value={v.tel} onChange={(e) => poner('tel', e.target.value.replace(/\D/g, '').slice(0, 8))} />
          </div>
        </div>
        <div className={'field full' + (malos.includes('correo') ? ' bad' : '')}>
          <label className="lbl" htmlFor="pc-correo">Correo electrónico <span className="req">*</span></label>
          <input id="pc-correo" className="inp" type="email" autoComplete="email" maxLength={200} value={v.correo} onChange={(e) => poner('correo', e.target.value)} />
        </div>
        <div className={'field full' + (malos.includes('autoriza') ? ' bad' : '')}>
          <label className="check">
            <input type="checkbox" checked={autoriza} onChange={(e) => { setAutoriza(e.target.checked); setMalos((m) => m.filter((y) => y !== 'autoriza')); }} />
            <span>{TEXTO_AUTORIZO}</span>
          </label>
        </div>
      </div>
      <div className="err" role="alert">{error}</div>
      <div className="wiz-foot" style={{ marginTop: 14, paddingTop: 16 }}>
        <span />
        <button type="submit" className="btn" disabled={enviando}>{enviando ? 'Enviando…' : 'Enviar mi precalificación'}</button>
      </div>
    </form>
  );
}

const Listo = ({ children }: { children?: React.ReactNode }) => (
  <div>
    <div className="okbox" style={{ marginTop: 0 }}><b>{MENSAJE_FINAL}.</b></div>
    {children}
  </div>
);

/* ------------------------------------------------------------------ */
/* Botón del cotizador: "Precalificarme con este banco"                */
/* ------------------------------------------------------------------ */
export function BotonPrecalificar({ propiedadId, banco }: { propiedadId: string; banco: string }) {
  const [abierto, setAbierto] = useState(false);
  const [hecho, setHecho] = useState(false);
  const cerrar = useCallback(() => setAbierto(false), []);
  return (
    <>
      <button type="button" className="btn brass" style={{ marginTop: 10 }} onClick={() => setAbierto(true)}>Precalificarme con este banco</button>
      {abierto && (
        <Modal titulo={`Precalificación con ${banco}`} alCerrar={cerrar}>
          {hecho ? <Listo><div className="wiz-foot"><span /><button type="button" className="btn" onClick={cerrar}>Cerrar</button></div></Listo>
            : <FormPrecal propiedadId={propiedadId} banco={banco} alTerminar={() => setHecho(true)} />}
        </Modal>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Agendar visita: antes pregunta por el crédito                       */
/* ------------------------------------------------------------------ */
type Paso = 'pregunta' | 'banco-si' | 'no' | 'form' | 'listo';

export function AgendarVisita({ propiedadId, mensaje, bancos }: { propiedadId: string; mensaje: string; bancos: string[] }) {
  const [abierto, setAbierto] = useState(false);
  const [paso, setPaso] = useState<Paso>('pregunta');
  const [via, setVia] = useState('');          // texto que se agrega al mensaje de WhatsApp
  const [banco, setBanco] = useState('');
  const cerrar = useCallback(() => setAbierto(false), []);

  function abrir() {
    // Si ya contestó antes en este navegador, se salta la pregunta
    const guardada = leer(LLAVE_RESPUESTA) ?? leer(LLAVE_RESPUESTA_VIEJA);
    const ultimoBanco = leer(LLAVE_BANCO) ?? leer(LLAVE_BANCO_VIEJA);
    if (guardada) {
      try { const g = JSON.parse(guardada) as { via: string; banco?: string }; setVia(g.via); if (g.banco) setBanco(g.banco); setPaso('listo'); setAbierto(true); return; } catch { /* sigue */ }
    }
    setPaso('pregunta');
    setBanco(ultimoBanco && bancos.includes(ultimoBanco) ? ultimoBanco : '');
    setAbierto(true);
  }
  function listo(texto: string, b?: string) {
    setVia(texto);
    guardar(LLAVE_RESPUESTA, JSON.stringify({ via: texto, banco: b }));
    setPaso('listo');
  }
  const enlace = enlaceWhatsApp(`${mensaje}${via ? ` (${via})` : ''}`);
  const Agendar = <div className="wiz-foot"><span /><a className="btn" target="_blank" rel="noopener noreferrer" href={enlace} onClick={() => { void registrarEvento(propiedadId, 'agendar'); }}>Agendar visita por WhatsApp</a></div>;
  const Select = (
    <select className="inp" aria-label="Banco" value={banco} onChange={(e) => setBanco(e.target.value)}>
      <option value="">Elija el banco…</option>
      {bancos.map((b) => <option key={b} value={b}>{b}</option>)}
    </select>
  );

  return (
    <>
      <button type="button" className="btn ghost" onClick={abrir}>Agendar visita</button>
      {abierto && (
        <Modal titulo={paso === 'form' ? `Precalificación con ${banco}` : 'Antes de agendar su visita'} alCerrar={cerrar}>
          {paso === 'pregunta' && (
            <>
              <p className="lbl" style={{ fontSize: 17 }}>¿Ya tiene crédito preaprobado?</p>
              <div className="opciones-v">
                <button type="button" className="pill" onClick={() => setPaso('banco-si')}>Sí, con el banco…</button>
                <button type="button" className="pill" onClick={() => listo('pagará de contado')}>Voy a pagar de contado</button>
                <button type="button" className="pill" onClick={() => setPaso('no')}>No</button>
              </div>
            </>
          )}
          {paso === 'banco-si' && (
            <>
              <p className="lbl">¿Con qué banco?</p>
              {Select}
              <div className="wiz-foot">
                <button type="button" className="btn ghost" onClick={() => setPaso('pregunta')}>Atrás</button>
                <button type="button" className="btn" disabled={!banco} onClick={() => listo(`crédito preaprobado con ${banco}`, banco)}>Continuar</button>
              </div>
            </>
          )}
          {paso === 'no' && (
            <>
              <p className="muted" style={{ marginTop: 0 }}>Para agendar una visita necesitamos que se precalifique: el banco le dirá hasta cuánto podría prestarle. Es gratis y no compromete.</p>
              <p className="lbl">¿Con qué banco quiere precalificarse?</p>
              {Select}
              <div className="wiz-foot">
                <button type="button" className="btn ghost" onClick={() => setPaso('pregunta')}>Atrás</button>
                <button type="button" className="btn" disabled={!banco} onClick={() => setPaso('form')}>{banco ? `Hacer mi precalificación con ${banco}` : 'Hacer mi precalificación'}</button>
              </div>
            </>
          )}
          {paso === 'form' && (
            <FormPrecal propiedadId={propiedadId} banco={banco} alTerminar={() => listo(`precalificándose con ${banco}`, banco)} />
          )}
          {paso === 'listo' && (
            via.startsWith('precalificándose')
              ? <Listo>{Agendar}</Listo>
              : <div><p style={{ marginTop: 0 }}>Listo: ya puede agendar su visita{via ? ` (${via})` : ''}.</p>{Agendar}
                <button type="button" className="btn ghost sm" onClick={() => { try { localStorage.removeItem(LLAVE_RESPUESTA); localStorage.removeItem(LLAVE_RESPUESTA_VIEJA); } catch { /* nada */ } setPaso('pregunta'); }}>Cambiar mi respuesta</button></div>
          )}
        </Modal>
      )}
    </>
  );
}
