'use client';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { type RespuestaComprador, type RespuestaPropietario, registrarComprador, registrarPropietario } from '@/lib/acciones';
import { type Campo, FORM_COMPRADOR, FORM_PROPIETARIO, MAX_FOTOS, MIN_FOTOS_RECOMENDADAS } from '@/lib/formularios';
import { type EstadoFoto, subirFotos } from '@/lib/fotos-cliente';
import { enlaceWhatsApp, numero } from '@/lib/formato';
import { tituloDe } from '@/lib/propiedades-texto';
import { PrecioPropiedad } from './Moneda';
import { Anillo } from './Anillo';
import { Foto } from './Foto';
import { SelectorFotos } from './SelectorFotos';

type Valor = string | number | string[] | null | undefined;
type Resp = Record<string, Valor>;

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

function vacio(v: Valor) {
  return v == null || v === '' || (Array.isArray(v) && !v.length);
}

/** Quita lo vacío y deja solo dígitos en el WhatsApp (igual que la demo). */
function limpio(R: Resp): Record<string, Valor> {
  const o: Record<string, Valor> = {};
  for (const k of Object.keys(R)) if (!vacio(R[k])) o[k] = typeof R[k] === 'string' ? (R[k] as string).trim() : R[k];
  if (typeof o['Número de WhatsApp'] === 'string') o['Número de WhatsApp'] = o['Número de WhatsApp'].replace(/\D/g, '');
  return o;
}

export function Formulario({ tipo }: { tipo: 'comprador' | 'propietario' }) {
  const def = tipo === 'propietario' ? FORM_PROPIETARIO : FORM_COMPRADOR;
  const [paso, setPaso] = useState(0);
  const [R, setR] = useState<Resp>({});
  const [T, setT] = useState<Record<string, string>>({}); // texto mostrado en campos numéricos
  const [malos, setMalos] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [fotos, setFotos] = useState<File[]>([]);
  const [comprador, setComprador] = useState<Extract<RespuestaComprador, { ok: true }> | null>(null);
  const [propietario, setPropietario] = useState<Extract<RespuestaPropietario, { ok: true }> | null>(null);

  const p = def.pasos[paso];

  useEffect(() => { window.scrollTo(0, 0); }, [paso, comprador, propietario]);

  function poner(c: string, v: Valor) {
    setR((r) => ({ ...r, [c]: v }));
    setMalos((m) => m.filter((x) => x !== c));
  }

  function validar(campos: Campo[]): string[] {
    const faltan: string[] = [];
    for (const c of campos) {
      let ok = true;
      const v = R[c.t];
      if (c.tipo === 'grid') {
        if (c.req) ok = c.filas!.every((f) => R[`${c.t} [${f}]`]);
      } else if (c.req) {
        ok = !vacio(v);
      }
      if (ok && v && c.tipo === 'email') ok = EMAIL.test(String(v).trim());
      if (ok && v && c.tipo === 'tel') ok = String(v).replace(/\D/g, '').length >= 8;
      if (!ok) faltan.push(c.t);
    }
    return faltan;
  }

  function siguiente() {
    const faltan = validar(p.campos);
    setMalos(faltan);
    if (faltan.length) {
      setError('Complete los campos marcados.');
      document.querySelector(`[data-campo="${CSS.escape(faltan[0])}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    setError('');
    if (paso < def.pasos.length - 1) setPaso(paso + 1);
    else void enviar();
  }

  function irAlCampo(nombres: string[]) {
    const idx = def.pasos.findIndex((s) => s.campos.some((c) => nombres.includes(c.t)));
    if (idx >= 0) setPaso(idx);
    setMalos(nombres);
  }

  async function enviar() {
    setEnviando(true);
    setError('');
    try {
      const datos = limpio(R);
      if (tipo === 'comprador') {
        const r = await registrarComprador(datos);
        if (!r.ok) { setError(r.error); if (r.campos?.length) irAlCampo(r.campos); }
        else setComprador(r);
      } else {
        const r = await registrarPropietario(datos);
        if (!r.ok) { setError(r.error); if (r.campos?.length) irAlCampo(r.campos); }
        else setPropietario(r);
      }
    } catch {
      setError('No pudimos enviar el formulario. Revise su conexión e intente de nuevo.');
    }
    setEnviando(false);
  }

  /* ----------------------------- Pantallas finales ----------------------------- */
  if (comprador) return <ResultadoComprador r={comprador} />;
  if (propietario) return <ResultadoPropietario r={propietario} fotos={fotos} />;

  /* ----------------------------- Campos ----------------------------- */
  function campo(c: Campo) {
    const v = R[c.t];
    const cls = 'field' + (c.medio ? ' half' : c.tercio ? ' third' : ' full') + (malos.includes(c.t) ? ' bad' : '');
    let cuerpo: React.ReactNode = null;

    if (c.tipo === 'texto' || c.tipo === 'tel' || c.tipo === 'email') {
      cuerpo = <input className="inp" type={c.tipo === 'texto' ? 'text' : c.tipo} maxLength={200}
        value={(v as string) ?? ''} onChange={(e) => poner(c.t, e.target.value)} />;
    } else if (c.tipo === 'numero') {
      cuerpo = <input className="inp" type="text" inputMode="decimal" maxLength={15} value={T[c.t] ?? ''}
        onChange={(e) => {
          const d = e.target.value.replace(/[^0-9.]/g, '');
          setT((t) => ({ ...t, [c.t]: d }));
          poner(c.t, d === '' || d === '.' ? null : Number(d));
        }}
        onBlur={() => { if (typeof v === 'number') setT((t) => ({ ...t, [c.t]: String(v) })); }} />;
    } else if (c.tipo === 'parrafo') {
      cuerpo = <textarea className="inp" rows={3} maxLength={2000} value={(v as string) ?? ''} onChange={(e) => poner(c.t, e.target.value)} />;
    } else if (c.tipo === 'una') {
      cuerpo = (
        <div className="pills">
          {c.ops!.map((o) => (
            <button type="button" key={o} className={`pill${v === o ? ' on' : ''}`} onClick={() => poner(c.t, v === o ? null : o)}>{o}</button>
          ))}
        </div>
      );
    } else if (c.tipo === 'varias') {
      const sel = (v as string[]) ?? [];
      cuerpo = (
        <div className="pills">
          {c.ops!.map((o) => (
            <button type="button" key={o} className={`pill${sel.includes(o) ? ' on' : ''}`}
              onClick={() => poner(c.t, sel.includes(o) ? sel.filter((x) => x !== o) : [...sel, o])}>{o}</button>
          ))}
        </div>
      );
    } else if (c.tipo === 'escala') {
      cuerpo = (
        <div className="scale">
          <span>{c.bajo}</span>
          {[1, 2, 3, 4, 5].map((k) => (
            <button type="button" key={k} className={`pill dot${v === k ? ' on' : ''}`} onClick={() => poner(c.t, k)}>{k}</button>
          ))}
          <span>{c.alto}</span>
        </div>
      );
    } else if (c.tipo === 'grid') {
      cuerpo = (
        <div className="gridq">
          {c.filas!.map((f) => {
            const k = `${c.t} [${f}]`;
            return (
              <div className="gr" key={f}>
                <span>{f}</span>
                <div className="pills">
                  {c.cols!.map((o) => (
                    <button type="button" key={o} className={`pill sm${R[k] === o ? ' on' : ''}`} onClick={() => { setR((r) => ({ ...r, [k]: o })); setMalos((m) => m.filter((x) => x !== c.t)); }}>{o}</button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      );
    }

    return (
      <div className={cls} data-campo={c.t} key={c.t}>
        <label className="lbl">{c.t}{c.req && <> <span className="req">*</span></>}</label>
        {c.ayuda && <div className="hint">{c.ayuda}</div>}
        {cuerpo}
      </div>
    );
  }

  const ultimo = paso === def.pasos.length - 1;
  return (
    <div className="wiz">
      <div className="wiz-head">
        <div className="eyebrow">Paso {paso + 1} de {def.pasos.length} · {p.titulo}</div>
        <h1>{def.titulo}</h1>
        <p className="muted">{def.intro}</p>
        <div className="steps">
          {def.pasos.map((x, k) => <i key={x.titulo} className={k < paso ? 'done' : k === paso ? 'on' : ''} />)}
        </div>
      </div>
      <div className="wiz-card">
        <h2>{p.titulo}</h2>
        <div className="fields">{p.campos.map(campo)}</div>

        {p.fotos && (
          <div className="field full" style={{ marginTop: 22 }}>
            <label className="lbl">Fotos de la propiedad</label>
            <div className="hint">Al menos {MIN_FOTOS_RECOMENDADAS}: fachada, sala, cocina, cada dormitorio, baños y jardín. Con luz de día y el teléfono horizontal. Puede agregarlas después con el link que le daremos.</div>
            <SelectorFotos archivos={fotos} onChange={setFotos} max={MAX_FOTOS} bloqueado={enviando} />
          </div>
        )}

        <div className="err" role="alert">{error}</div>
        <div className="wiz-foot">
          {paso ? <button type="button" className="btn ghost" disabled={enviando} onClick={() => { setError(''); setPaso(paso - 1); }}>Atrás</button> : <span />}
          <button type="button" className="btn" disabled={enviando} onClick={siguiente}>
            {enviando ? 'Enviando…' : ultimo ? 'Enviar' : 'Siguiente'}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ================================================================== */
/* Resultado del comprador                                             */
/* ================================================================== */
function ResultadoComprador({ r }: { r: Extract<RespuestaComprador, { ok: true }> }) {
  const altas = r.sintonias.filter((s) => s.tipo === 'Sintonía' && s.score >= 75);
  const otras = r.sintonias.filter((s) => !altas.includes(s));
  const item = (s: (typeof r.sintonias)[number]) => (
    <Link className="res" key={s.propiedad.id} href={`/propiedad/${s.propiedad.id}`}>
      <div className="res-img"><Foto id={s.propiedad.id} url={s.propiedad.fotos[0]} alt={tituloDe(s.propiedad)} /></div>
      <div>
        <div className="eyebrow">{s.propiedad.zona}</div>
        <div className="t">{tituloDe(s.propiedad)}</div>
        <div className="price" style={{ fontSize: 20 }}><PrecioPropiedad moneda={s.propiedad.moneda} precio={s.propiedad.precio} operacion={s.propiedad.operacion} /></div>
        <div className="x">{s.explicacion}</div>
      </div>
      <div className="res-ring"><Anillo score={s.score} size={64} /><span>{s.tipo}</span></div>
    </Link>
  );
  return (
    <div className="wiz">
      <div className="wiz-head">
        <div className="eyebrow">Perfil creado</div>
        <h1>Listo, {r.nombre}.</h1>
        <p className="muted">
          Su búsqueda: {r.resumen}. Cada propiedad nueva que entre se compara con su perfil y le avisamos por WhatsApp si tiene alta Sintonía.
          Además, nuestro equipo está buscando en todo el mercado por usted.
        </p>
      </div>
      <div className="wiz-card">
        {altas.length ? (
          <>
            <h2>{altas.length} {altas.length === 1 ? 'propiedad tiene' : 'propiedades tienen'} alta Sintonía con usted</h2>
            <div className="res-list">{altas.map(item)}</div>
          </>
        ) : (
          <>
            <h2>Todavía no tenemos una propiedad con alta Sintonía</h2>
            <p className="muted">Su perfil queda activo. En cuanto entre una que encaje, le escribimos.</p>
          </>
        )}
        {otras.length > 0 && (
          <>
            <h2 style={{ marginTop: 28 }}>También podrían interesarle</h2>
            <div className="res-list">{otras.map(item)}</div>
          </>
        )}
        <div className="wiz-foot">
          <Link className="btn ghost" href="/">Ver todas las propiedades</Link>
          <a className="btn" target="_blank" rel="noopener noreferrer" href={enlaceWhatsApp('Hola, acabo de crear mi perfil de búsqueda y quiero hablar con un asesor.')}>Hablar con un asesor</a>
        </div>
      </div>
    </div>
  );
}

/* ================================================================== */
/* Resultado del propietario (y subida de fotos)                       */
/* ================================================================== */
function ResultadoPropietario({ r, fotos }: { r: Extract<RespuestaPropietario, { ok: true }>; fotos: File[] }) {
  const [estados, setEstados] = useState<EstadoFoto[]>(fotos.map(() => 'pendiente'));
  const [fase, setFase] = useState<'subiendo' | 'listo' | 'error' | 'sin-fotos'>(fotos.length ? 'subiendo' : 'sin-fotos');
  const [resumen, setResumen] = useState({ subidas: 0, publicada: false });
  const [msg, setMsg] = useState('');
  const [copiado, setCopiado] = useState(false);
  const linkFotos = `/fotos/${r.id}?t=${r.token}`;
  const [origen, setOrigen] = useState('');
  useEffect(() => setOrigen(window.location.origin), []);

  useEffect(() => {
    if (!fotos.length) return;
    let vivo = true;
    (async () => {
      const res = await subirFotos(r.id, r.token, fotos, (k, e) => vivo && setEstados((prev) => { const c = [...prev]; c[k] = e; return c; }));
      if (!vivo) return;
      if (res.ok) { setResumen({ subidas: res.subidas, publicada: res.publicada }); setFase('listo'); }
      else { setMsg(res.error); setFase('error'); }
    })();
    return () => { vivo = false; };
  }, [fotos, r.id, r.token]);

  const hechas = estados.filter((e) => e === 'ok' || e === 'falla').length;
  const urls = useMemo(() => fotos.map((f) => URL.createObjectURL(f)), [fotos]);
  useEffect(() => () => urls.forEach((u) => URL.revokeObjectURL(u)), [urls]);

  const bloqueLink = (
    <div className="okbox" style={{ background: 'var(--brass-soft)' }}>
      <b>Guarde este link:</b> sirve para agregar o cambiar fotos más adelante. Es solo suyo, no lo comparta.
      <div style={{ marginTop: 8, wordBreak: 'break-all', fontSize: 13 }}>{origen}{linkFotos}</div>
      <button type="button" className="btn ghost sm" style={{ marginTop: 10 }} onClick={async () => {
        try { await navigator.clipboard.writeText(origen + linkFotos); setCopiado(true); } catch { window.prompt('Copie el link:', origen + linkFotos); }
      }}>{copiado ? 'Link copiado' : 'Copiar link'}</button>
    </div>
  );

  return (
    <div className="wiz">
      <div className="wiz-head">
        <div className="eyebrow">Código {r.id}</div>
        <h1>Gracias, {r.nombre}.</h1>
        <p className="muted">
          Recibimos su propiedad.
          {r.interesados > 0 && <> <b>{r.interesados} {r.interesados === 1 ? 'comprador registrado tiene' : 'compradores registrados tienen'} alta Sintonía con ella.</b></>}
        </p>
      </div>
      <div className="wiz-card">
        {fase === 'sin-fotos' && (
          <>
            <h2>Falta un paso: las fotos</h2>
            <p className="muted">{r.privado ? 'Su propiedad es un listado privado.' : 'Su propiedad se publica en cuanto suba al menos una foto.'}</p>
            <div className="wiz-foot"><span /><Link className="btn" href={linkFotos}>Subir fotos ahora</Link></div>
            {bloqueLink}
          </>
        )}
        {fase !== 'sin-fotos' && (
          <>
            <h2>{fase === 'subiendo' ? 'Subiendo sus fotos' : fase === 'listo' ? 'Fotos recibidas' : 'No pudimos subir las fotos'}</h2>
            <div className="previews">
              {urls.map((u, k) => (
                <div key={u} className={estados[k] === 'ok' ? 'ok' : ''} style={estados[k] === 'falla' ? { opacity: 0.35 } : undefined}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={u} alt={`Foto ${k + 1}`} />
                </div>
              ))}
            </div>
            <div className="bar"><i style={{ width: `${Math.round((100 * hechas) / fotos.length)}%` }} /></div>
            <div className="muted" style={{ fontSize: 13 }}>
              {fase === 'subiendo' && `Subiendo foto ${Math.min(hechas + 1, fotos.length)} de ${fotos.length}…`}
            </div>
            {fase === 'listo' && (
              <div className="okbox">
                <div className="serif" style={{ fontSize: 26 }}>
                  {resumen.publicada && !r.privado ? 'Su propiedad ya está publicada.' : 'Su propiedad quedó registrada como listado privado.'}
                </div>
                {resumen.subidas} {resumen.subidas === 1 ? 'foto recibida' : 'fotos recibidas'}.{' '}
                {resumen.publicada && !r.privado ? 'Ya la estamos comparando con cada comprador que entra.' : 'Solo la mostraremos a compradores verificados.'}
              </div>
            )}
            {fase === 'error' && <div className="err" role="alert">{msg} Puede intentarlo de nuevo con el link de abajo.</div>}
            {fase !== 'subiendo' && (
              <>
                <div className="wiz-foot">
                  <span />
                  {fase === 'listo' && resumen.publicada && !r.privado
                    ? <Link className="btn" href={`/propiedad/${r.id}`}>Ver mi propiedad</Link>
                    : <Link className="btn" href={linkFotos}>Subir fotos</Link>}
                </div>
                {bloqueLink}
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}
