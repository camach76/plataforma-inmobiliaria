'use client';
import Link from 'next/link';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { type RespuestaComprador, type RespuestaPropietario, registrarComprador, registrarPropietario } from '@/lib/acciones';
import { conComas, esCorreoValido, esTelefonoGT, numeroDeTexto, varasAM2 } from '@/lib/campos';
import {
  type Campo, type Resp, type Valor, BANCOS_BASE, FORM_COMPRADOR, FORM_PROPIETARIO, MAX_FOTOS, MIN_FOTOS_RECOMENDADAS, MONEDAS,
  OPCION_OTRO_BANCO, limpiarOcultos, llaveMoneda, visible,
} from '@/lib/formularios';
import { type EstadoFoto, subirFotos } from '@/lib/fotos-cliente';
import { type ArchivosPropiedad, type EstadoDoc, subirDocumentos } from '@/lib/documentos-cliente';
import { enlaceWhatsApp } from '@/lib/formato';
import { tituloDe } from '@/lib/propiedades-texto';
import { borrarBorrador, guardarBorrador, leerBorrador } from '@/lib/cuenta/borrador';
import { BotonGoogle } from './cuenta/BotonGoogle';
import { PrecioPropiedad } from './Moneda';
import { Anillo } from './Anillo';
import { Foto } from './Foto';
import { SelectorFotos } from './SelectorFotos';

const vacio = (v: Valor) => v == null || v === '' || (Array.isArray(v) && !v.length);
const SUBIR_DESPUES = 'Las fotos las subiré después';
const TIPOS_ARCHIVO = '.pdf,.jpg,.jpeg,.png,.doc,.docx';
const MAX_MB_DOC = 15;

/** Valores que ya traen los campos al abrir: moneda en quetzales y terreno en m². */
function valoresIniciales(campos: Campo[]): Resp {
  const r: Resp = {};
  for (const c of campos) {
    if (c.tipo === 'dinero') r[llaveMoneda(c)] = MONEDAS[0];
    if (c.tipo === 'medida') r[c.unidad ?? `${c.t} [unidad]`] = 'm²';
  }
  return r;
}

/** Quita lo vacío y lo que quedó oculto; deja solo dígitos en el WhatsApp y respeta las opciones filtradas. */
function limpio(def: typeof FORM_PROPIETARIO, R: Resp): Record<string, Valor> {
  const o: Record<string, Valor> = {};
  const vistos = limpiarOcultos(def, R);
  for (const k of Object.keys(vistos)) if (!vacio(vistos[k])) o[k] = typeof vistos[k] === 'string' ? (vistos[k] as string).trim() : vistos[k];
  if (typeof o['Número de WhatsApp'] === 'string') o['Número de WhatsApp'] = o['Número de WhatsApp'].replace(/\D/g, '');
  for (const c of def.pasos.flatMap((p) => p.campos)) {
    if (c.filtrarOps && Array.isArray(o[c.t])) {
      const ok = c.filtrarOps(R);
      const sel = (o[c.t] as string[]).filter((x) => ok.includes(x));
      if (sel.length) o[c.t] = sel; else delete o[c.t];
    }
  }
  return o;
}

/** Texto de un monto mientras se escribe: con comas y sin que el cursor salte al final. */
function InputDinero({ texto, onCambio, etiqueta }: { texto: string; onCambio: (t: string) => void; etiqueta: string }) {
  const ref = useRef<HTMLInputElement>(null);
  const cursor = useRef<number | null>(null);
  useLayoutEffect(() => {
    if (cursor.current != null && ref.current) {
      ref.current.setSelectionRange(cursor.current, cursor.current);
      cursor.current = null;
    }
  });
  return (
    <input ref={ref} className="inp" type="text" inputMode="decimal" autoComplete="off" maxLength={20} value={texto} aria-label={etiqueta} placeholder="0"
      onChange={(e) => {
        const el = e.target;
        const antes = el.value.slice(0, el.selectionStart ?? el.value.length).replace(/[^0-9.]/g, '').length;
        const nuevo = conComas(el.value);
        let pos = 0;
        let cuenta = 0;
        while (pos < nuevo.length && cuenta < antes) { if (/[0-9.]/.test(nuevo[pos])) cuenta++; pos++; }
        cursor.current = pos;
        onCambio(nuevo);
      }} />
  );
}

/** Cómo está el acceso con Google en /vender (lo calcula la página en el servidor). */
export type AccesoVender = {
  exigir: boolean; // Google activo y no hay sesión: el último paso pide entrar antes de enviar
  disponible: boolean;
  correo: string | null; // correo de la sesión, si ya entró
  retorno: boolean; // se vuelve de Google: hay que restaurar el borrador
  errorLogin: boolean;
};

export function Formulario({ tipo, bancos, acceso }: { tipo: 'comprador' | 'propietario'; bancos?: string[]; acceso?: AccesoVender }) {
  const def = tipo === 'propietario' ? FORM_PROPIETARIO : FORM_COMPRADOR;
  const [paso, setPaso] = useState(0);
  const [R, setR] = useState<Resp>(() => valoresIniciales(def.pasos.flatMap((s) => s.campos)));
  const [T, setT] = useState<Record<string, string>>({}); // texto mostrado en campos numéricos
  const [malos, setMalos] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [fotos, setFotos] = useState<File[]>([]);
  const [docs, setDocs] = useState<ArchivosPropiedad>({});
  const [comprador, setComprador] = useState<Extract<RespuestaComprador, { ok: true }> | null>(null);
  const [propietario, setPropietario] = useState<Extract<RespuestaPropietario, { ok: true }> | null>(null);
  const [restaurado, setRestaurado] = useState(false);

  const p = def.pasos[paso];
  const listaBancos = useMemo(() => [...(bancos?.length ? bancos : BANCOS_BASE), OPCION_OTRO_BANCO], [bancos]);
  const subirDespues = R[SUBIR_DESPUES] === 'Sí';

  useEffect(() => { window.scrollTo(0, 0); }, [paso, comprador, propietario]);

  // Al volver de Google: se devuelve el formulario tal como estaba, en el último paso
  useEffect(() => {
    if (tipo !== 'propietario' || !acceso?.retorno) return;
    let b = null;
    try { b = leerBorrador(window.localStorage); } catch { /* sin almacenamiento */ }
    if (!b) return;
    try { borrarBorrador(window.localStorage); } catch { /* nada */ }
    setR((r) => ({ ...r, ...(b.respuestas as Resp) }));
    setT(b.textos);
    setPaso(Math.min(Math.max(b.paso, 0), def.pasos.length - 1));
    setRestaurado(true);
  }, [tipo, acceso?.retorno, def.pasos.length]);

  /** Guarda el formulario en este navegador justo antes de ir a Google. */
  function guardarAntesDeGoogle() {
    try { guardarBorrador(window.localStorage, { respuestas: R, textos: T, paso }); } catch { /* sin almacenamiento */ }
  }

  function poner(c: string, v: Valor) {
    setR((r) => ({ ...r, [c]: v }));
    setMalos((m) => m.filter((x) => x !== c));
  }

  /** Revisa lo que se ve en el paso. Devuelve cada campo con problema y qué decirle. */
  function validar(campos: Campo[]): { t: string; msg: string }[] {
    const probs: { t: string; msg: string }[] = [];
    for (const c of campos) {
      if (c.tipo === 'nota' || c.oculto || c.derivado || !visible(c, R)) continue;
      const v = R[c.t];
      let msg = '';
      if (c.tipo === 'grid') {
        if (c.req && !c.filas!.every((f) => R[`${c.t} [${f}]`])) msg = 'Complete los campos marcados.';
      } else if (c.req && vacio(v)) {
        msg = 'Complete los campos marcados.';
      } else if (!vacio(v)) {
        if (c.tipo === 'email' && !esCorreoValido(String(v))) msg = 'Escriba un correo válido, por ejemplo nombre@correo.com.';
        else if (c.tipo === 'tel' && String(v).replace(/\D/g, '').length < 8) msg = 'El teléfono debe tener al menos 8 dígitos.';
        else if (c.tipo === 'tel8' && !esTelefonoGT(String(v))) msg = 'El teléfono debe tener exactamente 8 dígitos (sin el +502).';
        else if (c.tipo === 'numero' && typeof v === 'number') {
          if (c.entero && !Number.isInteger(v)) msg = `${c.etiqueta ?? c.t}: escriba un número entero.`;
          else if ((c.min != null && v < c.min) || (c.max != null && v > c.max)) msg = `${c.etiqueta ?? c.t}: escriba un valor entre ${c.min ?? 0} y ${c.max}.`;
        }
      }
      if (msg) probs.push({ t: c.t, msg });
    }
    return probs;
  }

  function siguiente() {
    const probs = validar(p.campos);
    setMalos(probs.map((x) => x.t));
    if (probs.length) {
      setError(probs[0].msg);
      document.querySelector(`[data-campo="${CSS.escape(probs[0].t)}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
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
      const datos = limpio(def, R);
      if (tipo === 'comprador') {
        const r = await registrarComprador(datos);
        if (!r.ok) { setError(r.error); if (r.campos?.length) irAlCampo(r.campos); }
        else setComprador(r);
      } else {
        // Sin fotos elegidas: queda marcada como "las subo después" para que el equipo la vea pendiente
        if (!fotos.length || subirDespues) datos[SUBIR_DESPUES] = 'Sí';
        const r = await registrarPropietario(datos);
        if (!r.ok) { setError(r.error); if (r.campos?.length) irAlCampo(r.campos); }
        else { setPropietario(r); try { borrarBorrador(window.localStorage); } catch { /* nada */ } }
      }
    } catch {
      setError('No pudimos enviar el formulario. Revise su conexión e intente de nuevo.');
    }
    setEnviando(false);
  }

  /* ----------------------------- Pantallas finales ----------------------------- */
  if (comprador) return <ResultadoComprador r={comprador} />;
  if (propietario) return <ResultadoPropietario r={propietario} fotos={subirDespues ? [] : fotos} docs={docs} />;

  /* ----------------------------- Campos ----------------------------- */
  function campo(c: Campo) {
    if (c.oculto || c.derivado || !visible(c, R)) return null;
    const v = R[c.t];
    const nombre = c.etiqueta ?? c.t;

    if (c.tipo === 'nota') {
      return <div className="field full nota" key={c.t}>{c.texto}</div>;
    }
    if (c.tipo === 'casilla') {
      return (
        <div className={'field full' + (malos.includes(c.t) ? ' bad' : '')} data-campo={c.t} key={c.t}>
          <label className="check">
            <input type="checkbox" checked={v === 'Sí'} onChange={(e) => poner(c.t, e.target.checked ? 'Sí' : null)} />
            <span>{nombre}</span>
          </label>
          {c.ayuda && <div className="hint" style={{ marginLeft: 34 }}>{c.ayuda}</div>}
        </div>
      );
    }

    const cls = 'field' + (c.medio ? ' half' : c.tercio ? ' third' : ' full') + (malos.includes(c.t) ? ' bad' : '');
    let cuerpo: React.ReactNode = null;
    const ops = c.filtrarOps ? c.filtrarOps(R) : c.ops;

    if (c.tipo === 'texto' || c.tipo === 'tel' || c.tipo === 'email') {
      cuerpo = <input className="inp" type={c.tipo === 'texto' ? 'text' : c.tipo} maxLength={200}
        value={(v as string) ?? ''} onChange={(e) => poner(c.t, e.target.value)} />;
    } else if (c.tipo === 'tel8') {
      cuerpo = (
        <div className="tel8">
          <span className="pref" aria-hidden="true">+502</span>
          <input className="inp" type="tel" inputMode="numeric" autoComplete="tel-national" maxLength={8} placeholder="55551234" aria-label={`${nombre} (8 dígitos, después del +502)`}
            value={(v as string) ?? ''} onChange={(e) => poner(c.t, e.target.value.replace(/\D/g, '').slice(0, 8))} />
        </div>
      );
    } else if (c.tipo === 'numero') {
      cuerpo = <input className="inp" type="text" inputMode={c.entero ? 'numeric' : 'decimal'} maxLength={15} value={T[c.t] ?? ''}
        onChange={(e) => {
          const d = e.target.value.replace(/[^0-9.]/g, '');
          setT((t) => ({ ...t, [c.t]: d }));
          poner(c.t, d === '' || d === '.' ? null : Number(d));
        }}
        onBlur={() => { if (typeof v === 'number') setT((t) => ({ ...t, [c.t]: String(v) })); }} />;
    } else if (c.tipo === 'dinero') {
      const llave = llaveMoneda(c);
      const actual = R[llave] === MONEDAS[1] ? 'US$' : 'Q';
      cuerpo = (
        <div className="money">
          <div className="money-pick" role="group" aria-label={`Moneda de ${nombre}`}>
            {(['Q', 'US$'] as const).map((m) => (
              <button type="button" key={m} className={actual === m ? 'on' : ''} aria-pressed={actual === m}
                onClick={() => poner(llave, m === 'Q' ? MONEDAS[0] : MONEDAS[1])}>{m}</button>
            ))}
          </div>
          <InputDinero etiqueta={nombre} texto={T[c.t] ?? ''}
            onCambio={(t) => { setT((x) => ({ ...x, [c.t]: t })); poner(c.t, numeroDeTexto(t)); }} />
        </div>
      );
    } else if (c.tipo === 'medida') {
      const llaveU = c.unidad ?? `${c.t} [unidad]`;
      const enVaras = R[llaveU] === 'varas²';
      cuerpo = (
        <>
          <div className="money">
            <InputDinero etiqueta={nombre} texto={T[c.t] ?? ''}
              onCambio={(t) => { setT((x) => ({ ...x, [c.t]: t })); poner(c.t, numeroDeTexto(t)); }} />
            <select className="inp unidad" aria-label="Unidad del terreno" value={enVaras ? 'varas²' : 'm²'} onChange={(e) => poner(llaveU, e.target.value)}>
              <option value="m²">m²</option>
              <option value="varas²">varas²</option>
            </select>
          </div>
          {enVaras && typeof v === 'number' && <div className="hint" style={{ marginTop: 6 }}>≈ {conComas(String(varasAM2(v)))} m² (1 vara² = 0.6987 m²)</div>}
        </>
      );
    } else if (c.tipo === 'lista') {
      cuerpo = (
        <select className="inp" value={v == null ? '' : String(v)} onChange={(e) => poner(c.t, e.target.value === '' ? null : e.target.value === '10+' ? '10+' : Number(e.target.value))}>
          <option value="">Elija…</option>
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => <option key={n} value={n}>{n}</option>)}
          <option value="10+">10+</option>
        </select>
      );
    } else if (c.tipo === 'banco') {
      cuerpo = (
        <select className="inp" value={(v as string) ?? ''} onChange={(e) => poner(c.t, e.target.value || null)}>
          <option value="">Elija…</option>
          {listaBancos.map((b) => <option key={b} value={b}>{b}</option>)}
        </select>
      );
    } else if (c.tipo === 'parrafo') {
      cuerpo = <textarea className="inp" rows={3} maxLength={2000} value={(v as string) ?? ''} onChange={(e) => poner(c.t, e.target.value)} />;
    } else if (c.tipo === 'una') {
      cuerpo = (
        <>
          <div className="pills">
            {ops!.map((o) => (
              <button type="button" key={o} className={`pill${v === o ? ' on' : ''}`} aria-pressed={v === o}
                onClick={() => {
                  const nuevo = v === o ? null : o;
                  poner(c.t, nuevo);
                  if (c.adjunto && nuevo !== 'Sí') setDocs((d) => ({ ...d, [c.adjunto!]: undefined }));
                }}>{o}</button>
            ))}
          </div>
          {c.adjunto && v === 'Sí' && (
            <ArchivoOpcional archivo={docs[c.adjunto]} alElegir={(f) => setDocs((d) => ({ ...d, [c.adjunto!]: f }))} alError={setError} />
          )}
        </>
      );
    } else if (c.tipo === 'varias') {
      const sel = (v as string[]) ?? [];
      cuerpo = (
        <div className="pills">
          {ops!.map((o) => (
            <button type="button" key={o} className={`pill${sel.includes(o) ? ' on' : ''}`} aria-pressed={sel.includes(o)}
              onClick={() => {
                if (c.excluyente && o === c.excluyente) return poner(c.t, sel.includes(o) ? [] : [o]);
                const base = c.excluyente ? sel.filter((x) => x !== c.excluyente) : sel;
                poner(c.t, base.includes(o) ? base.filter((x) => x !== o) : [...base, o]);
              }}>{o}</button>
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

    // Campo de otro banco: el de "¿Cuál otro banco?" ya es texto; la nota del condominio va como ayuda
    return (
      <div className={cls} data-campo={c.t} key={c.t}>
        <label className="lbl">{nombre}{c.req && <> <span className="req">*</span></>}</label>
        {c.ayuda && <div className="hint">{c.ayuda}</div>}
        {cuerpo}
      </div>
    );
  }

  const ultimo = paso === def.pasos.length - 1;
  const pideGoogle = tipo === 'propietario' && ultimo && !!acceso?.exigir; // hay que entrar con Google antes de enviar
  const correoForm = String(R['Correo electrónico'] ?? '').trim().toLowerCase();
  const bloqueFotos = p.fotos && (
    <div className="field full" style={{ marginBottom: 22 }}>
      <label className="lbl">Fotos de la propiedad</label>
      <div className="hint">
        Tómelas de día y con el celular en horizontal. Al menos {MIN_FOTOS_RECOMENDADAS}, si puede. Qué fotografiar:
      </div>
      <ul className="guia-fotos" aria-label="Guía de fotos">
        {['Fachada', 'Sala', 'Comedor', 'Cocina', 'Cada dormitorio', 'Baños', 'Jardín o terraza', 'Vista'].map((x) => <li key={x}>{x}</li>)}
      </ul>
      {subirDespues ? (
        <div className="nota">Quedará pendiente de fotos. Al terminar le damos un link para subirlas cuando quiera.</div>
      ) : (
        <SelectorFotos archivos={fotos} onChange={setFotos} max={MAX_FOTOS} bloqueado={enviando} />
      )}
    </div>
  );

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
        {restaurado && (
          <div className="sesion-ok" role="status">Recuperamos lo que había escrito. Si había elegido archivos (avalúo o estudio de mercado), vuelva a adjuntarlos.</div>
        )}
        {tipo === 'propietario' && ultimo && acceso?.correo && (
          <div className="sesion-ok" role="status">
            Entró con Google como <b>{acceso.correo}</b>. Su propiedad quedará en su cuenta.
            {correoForm && correoForm !== acceso.correo.toLowerCase() && ' Guardaremos también el correo que escribió en el formulario.'}
          </div>
        )}
        {pideGoogle ? (
          <div className="gate-vender">
            <h3>Un último paso: su cuenta</h3>
            <p>Para publicar y seguir su propiedad, entre con su cuenta de Google.</p>
            {acceso?.errorLogin && <div className="err" role="alert" style={{ marginBottom: 10 }}>No pudimos entrar con Google. Intente de nuevo.</div>}
            <BotonGoogle disponible={acceso!.disponible} siguiente="/vender" texto="Entrar con Google" antes={guardarAntesDeGoogle} />
            <p className="muted" style={{ fontSize: 13, margin: '14px 0 0' }}>Guardamos lo que escribió: al volver, su formulario sigue donde lo dejó. Después podrá subir sus fotos.</p>
          </div>
        ) : (
          <>
            {bloqueFotos}
            <div className="fields">{p.campos.map(campo)}</div>
          </>
        )}

        <div className="err" role="alert">{error}</div>
        <div className="wiz-foot">
          {paso ? <button type="button" className="btn ghost" disabled={enviando} onClick={() => { setError(''); setMalos([]); setPaso(paso - 1); }}>Atrás</button> : <span />}
          {pideGoogle ? <span /> : (
            <button type="button" className="btn" disabled={enviando} onClick={siguiente}>
              {enviando ? 'Enviando…' : ultimo ? 'Enviar' : 'Siguiente'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/** Archivo opcional (avalúo o estudio de mercado). Se sube al terminar, con el resto. */
function ArchivoOpcional({ archivo, alElegir, alError }: { archivo?: File; alElegir: (f?: File) => void; alError: (m: string) => void }) {
  return (
    <div className="archivo">
      {archivo ? (
        <div className="archivo-ok"><span>{archivo.name}</span>
          <button type="button" className="btn ghost sm" onClick={() => alElegir(undefined)}>Quitar</button></div>
      ) : (
        <label className="btn ghost sm" style={{ cursor: 'pointer' }}>
          Subir archivo (opcional)
          <input type="file" accept={TIPOS_ARCHIVO} hidden onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (!f) return;
            if (f.size > MAX_MB_DOC * 1024 * 1024) { alError(`El archivo debe pesar menos de ${MAX_MB_DOC} MB.`); return; }
            if (!/\.(pdf|jpe?g|png|docx?)$/i.test(f.name)) { alError('Solo se aceptan archivos PDF, JPG, PNG o Word.'); return; }
            alError('');
            alElegir(f);
          }} />
        </label>
      )}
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
/* Resultado del propietario (y subida de fotos y documentos)          */
/* ================================================================== */
function ResultadoPropietario({ r, fotos, docs }: { r: Extract<RespuestaPropietario, { ok: true }>; fotos: File[]; docs: ArchivosPropiedad }) {
  const [estados, setEstados] = useState<EstadoFoto[]>(fotos.map(() => 'pendiente'));
  const [fase, setFase] = useState<'subiendo' | 'listo' | 'error' | 'sin-fotos'>(fotos.length ? 'subiendo' : 'sin-fotos');
  const [resumen, setResumen] = useState({ subidas: 0, publicada: false });
  const [msg, setMsg] = useState('');
  const [copiado, setCopiado] = useState(false);
  const [estadoDocs, setEstadoDocs] = useState<Partial<Record<keyof ArchivosPropiedad, EstadoDoc>>>({});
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

  // Avalúo y estudio de mercado (si los eligió): van a un almacenamiento privado
  useEffect(() => {
    if (!docs.avaluo && !docs.estudio) return;
    let vivo = true;
    void subirDocumentos(r.id, r.token, docs, (t, e) => vivo && setEstadoDocs((p) => ({ ...p, [t]: e })));
    return () => { vivo = false; };
  }, [docs, r.id, r.token]);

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

  const avisoDocs = (['avaluo', 'estudio'] as const).filter((t) => docs[t]).map((t) => {
    const e = estadoDocs[t];
    const nombre = t === 'avaluo' ? 'Avalúo' : 'Estudio de mercado';
    return <div key={t} className="muted" style={{ fontSize: 13, marginTop: 8 }}>{nombre}: {e === 'ok' ? 'recibido' : e === 'falla' ? 'no pudimos subirlo; envíelo por WhatsApp a su asesor' : 'subiendo…'}</div>;
  });

  return (
    <div className="wiz">
      <div className="wiz-head">
        <div className="eyebrow">Código {r.id}</div>
        <h1>Gracias, {r.nombre}.</h1>
        <p className="muted">
          Recibimos su propiedad.
          {r.interesados > 0 && <> <b>{r.interesados} {r.interesados === 1 ? 'comprador registrado tiene' : 'compradores registrados tienen'} alta Sintonía con ella.</b></>}
        </p>
        {r.exclusiva && (
          <div className="okbox" style={{ marginTop: 16 }}>
            <b>Ekaterina, de INMOBO, le contactará para coordinar la visita y el contrato de exclusividad.</b>
          </div>
        )}
      </div>
      <div className="wiz-card">
        {fase === 'sin-fotos' && (
          <>
            <h2>Fotos pendientes</h2>
            <p className="muted">
              {r.exclusiva
                ? 'Su propiedad no aparece en el catálogo público. Si ya tiene fotos, puede subirlas ahora; si no, las fotos profesionales están incluidas en su servicio.'
                : r.privado
                  ? 'Su propiedad es un listado privado.'
                  : 'Su propiedad se publica en cuanto suba al menos una foto.'}
            </p>
            <div className="wiz-foot"><span /><Link className="btn" href={linkFotos}>Subir fotos ahora</Link></div>
            {avisoDocs}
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
                  {r.exclusiva
                    ? 'Su propiedad quedó registrada como exclusiva INMOBO.'
                    : resumen.publicada && !r.privado ? 'Su propiedad ya está publicada.' : 'Su propiedad quedó registrada como listado privado.'}
                </div>
                {resumen.subidas} {resumen.subidas === 1 ? 'foto recibida' : 'fotos recibidas'}.{' '}
                {r.exclusiva
                  ? 'No aparece en el catálogo público; ya la estamos comparando con cada comprador que entra.'
                  : resumen.publicada && !r.privado ? 'Ya la estamos comparando con cada comprador que entra.' : 'Solo la mostraremos a compradores verificados.'}
              </div>
            )}
            {fase === 'error' && <div className="err" role="alert">{msg} Puede intentarlo de nuevo con el link de abajo.</div>}
            {avisoDocs}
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
