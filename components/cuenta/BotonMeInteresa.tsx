'use client';
import { useState, useTransition } from 'react';
import { solicitarExclusiva } from '@/lib/exclusivas-acciones';

export const MENSAJE_EXCLUSIVA = 'Ekaterina le llamará para darle los detalles';

/** "Me interesa" de una exclusiva. Si el perfil aún no tiene teléfono, lo pide (8 dígitos, +502). */
export function BotonMeInteresa({ propiedadId, tieneTelefono, yaSolicitada }: { propiedadId: string; tieneTelefono: boolean; yaSolicitada: boolean }) {
  const [hecho, setHecho] = useState(yaSolicitada);
  const [pedir, setPedir] = useState(!tieneTelefono);
  const [tel, setTel] = useState('');
  const [error, setError] = useState('');
  const [pendiente, iniciar] = useTransition();

  if (hecho) return <div className="excl-ok" role="status">{MENSAJE_EXCLUSIVA}.</div>;

  function enviar() {
    setError('');
    if (pedir && tel.length !== 8) { setError('Escriba su teléfono de 8 dígitos (sin el +502).'); return; }
    iniciar(async () => {
      const r = await solicitarExclusiva({ propiedadId, telefono: pedir ? tel : undefined });
      if (r.ok) setHecho(true);
      else { setError(r.error); if (r.pedirTelefono) setPedir(true); }
    });
  }

  return (
    <div>
      {pedir && (
        <div className="tel-excl">
          <div className="tel8">
            <span className="pref" aria-hidden="true">+502</span>
            <input className="inp" type="tel" inputMode="numeric" autoComplete="tel-national" maxLength={8} placeholder="55551234"
              aria-label="Su teléfono (8 dígitos, después del +502)" value={tel} onChange={(e) => setTel(e.target.value.replace(/\D/g, '').slice(0, 8))} />
          </div>
        </div>
      )}
      {error && <div className="err" role="alert" style={{ marginBottom: 8 }}>{error}</div>}
      <button type="button" className="btn" style={{ width: '100%' }} disabled={pendiente} onClick={enviar}>{pendiente ? 'Enviando…' : 'Me interesa'}</button>
    </div>
  );
}
