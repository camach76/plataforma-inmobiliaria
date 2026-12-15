'use client';
import Link from 'next/link';
import { useState, useTransition } from 'react';
import { estudioDePropiedades, estudioManual } from '@/lib/estudio/acciones';
import { conComas, numeroDeTexto } from '@/lib/campos';

export type OpcionPropiedad = { id: string; tipo: string; zona: string; operacion: string; m2: number | null; precio: number | null; moneda: string; exclusiva: boolean };

export function NuevoEstudio({ propiedades }: { propiedades: OpcionPropiedad[] }) {
  const [modo, setModo] = useState<'catalogo' | 'manual'>('catalogo');
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [f, setF] = useState({ tipo: '', zona: '', m2c: '', dormitorios: '', precio: '', moneda: 'US$' as 'Q' | 'US$', operacion: 'Vender' as 'Vender' | 'Rentar' | 'Vender y rentar' });
  const [error, setError] = useState('');
  const [hecho, setHecho] = useState<{ id: string; aviso: string } | null>(null);
  const [pendiente, iniciar] = useTransition();
  const alternar = (id: string) => setSel((s) => { const x = new Set(s); if (x.has(id)) x.delete(id); else x.add(id); return x; });

  function porPropiedades() {
    setError(''); setHecho(null);
    iniciar(async () => {
      const r = await estudioDePropiedades([...sel]);
      if (r.ok) setHecho({ id: r.id, aviso: 'Listo: el estudio se generó.' });
      else setError(r.error);
    });
  }
  function manual() {
    setError(''); setHecho(null);
    const m2c = numeroDeTexto(f.m2c);
    if (f.tipo.trim().length < 2 || f.zona.trim().length < 2 || !m2c) { setError('Escriba al menos el tipo, la zona y los m² de construcción.'); return; }
    iniciar(async () => {
      const r = await estudioManual({
        tipo: f.tipo.trim(), zona: f.zona.trim(), operacion: f.operacion, m2c, moneda: f.moneda,
        dormitorios: f.dormitorios === '' ? null : Number(f.dormitorios), precio: numeroDeTexto(f.precio) || null,
      });
      if (r.ok) setHecho({ id: r.id, aviso: r.estado === 'revision' ? 'Listo, pero con pocos comparables: revíselo a mano.' : 'Listo: el estudio se generó.' });
      else setError(r.error);
    });
  }

  return (
    <>
      <div className="toolbar">
        <div className="seg">
          <button className={modo === 'catalogo' ? 'on' : ''} onClick={() => setModo('catalogo')}>Propiedades del catálogo</button>
          <button className={modo === 'manual' ? 'on' : ''} onClick={() => setModo('manual')}>Propiedad que no está en la plataforma</button>
        </div>
      </div>

      {modo === 'catalogo' ? (
        <>
          <p className="muted">Escoja 3 o más propiedades: el estudio las compara entre sí (precio por m², rango y mediana).</p>
          <div className="est-pick">
            {propiedades.map((p) => (
              <label key={p.id}>
                <input type="checkbox" checked={sel.has(p.id)} onChange={() => alternar(p.id)} />
                <span><b>{p.tipo} · {p.zona}</b>{p.exclusiva ? ' · exclusiva' : ''}<br />
                  <span className="muted">{p.id} · {p.m2 ? `${p.m2} m²` : 'sin m²'} · {p.precio ? `${p.moneda} ${p.precio.toLocaleString('en-US')}` : 'sin precio'}</span></span>
              </label>
            ))}
          </div>
          <div className="toolbar">
            <button className="btn" disabled={pendiente || sel.size < 3} onClick={porPropiedades}>{pendiente ? 'Generando…' : 'Hacer estudio de mercado'}</button>
            <span className="muted" style={{ fontSize: 13 }}>{sel.size} escogidas {sel.size < 3 && '(mínimo 3)'}</span>
          </div>
        </>
      ) : (
        <>
          <p className="muted">Escriba los datos de la propiedad (nunca dirección ni edificio). Se buscan comparables en INMOBO y en portales públicos; puede tardar uno o dos minutos.</p>
          <div className="est-form">
            <label className="lbl">Tipo<input className="inp" value={f.tipo} placeholder="Apartamento" onChange={(e) => setF({ ...f, tipo: e.target.value })} /></label>
            <label className="lbl">Zona<input className="inp" value={f.zona} placeholder="Zona 14" onChange={(e) => setF({ ...f, zona: e.target.value })} /></label>
            <label className="lbl">m² de construcción<input className="inp" inputMode="decimal" value={f.m2c} onChange={(e) => setF({ ...f, m2c: conComas(e.target.value) })} /></label>
            <label className="lbl">Dormitorios<input className="inp" inputMode="numeric" value={f.dormitorios} onChange={(e) => setF({ ...f, dormitorios: e.target.value.replace(/\D/g, '').slice(0, 2) })} /></label>
            <label className="lbl">Operación
              <select className="inp" value={f.operacion} onChange={(e) => setF({ ...f, operacion: e.target.value as typeof f.operacion })}>
                <option>Vender</option><option>Rentar</option><option>Vender y rentar</option>
              </select></label>
            <label className="lbl">Precio actual (opcional)
              <span className="money">
                <select className="inp unidad" aria-label="Moneda" value={f.moneda} onChange={(e) => setF({ ...f, moneda: e.target.value as 'Q' | 'US$' })}><option>US$</option><option>Q</option></select>
                <input className="inp" inputMode="decimal" value={f.precio} onChange={(e) => setF({ ...f, precio: conComas(e.target.value) })} />
              </span></label>
          </div>
          <div className="toolbar">
            <button className="btn" disabled={pendiente} onClick={manual}>{pendiente ? 'Buscando y generando…' : 'Hacer estudio de mercado'}</button>
          </div>
        </>
      )}

      {error && <div className="err" role="alert">{error}</div>}
      {hecho && (
        <div className="okbox">
          <b>{hecho.aviso}</b>
          <div style={{ marginTop: 10, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <a className="btn" href={`/panel/estudios/${hecho.id}/pdf`} target="_blank" rel="noopener noreferrer">Abrir PDF</a>
            <Link className="btn ghost" href={`/panel/estudios/${hecho.id}`}>Ver comparables</Link>
          </div>
        </div>
      )}
    </>
  );
}
