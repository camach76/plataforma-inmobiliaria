'use client';
import { useCallback, useMemo, useState } from 'react';
import { Campo } from '@/components/cotizador/Campo';
import { Negocio } from '@/components/cotizador/Negocio';
import { Vivir } from '@/components/cotizador/Vivir';
import { type EstudioCot, type PropiedadCot, fmt } from '@/components/cotizador/util';
import { type EstadoCot, ajustar, financiamientoDe, paramsDesdeEstado } from '@/lib/cotizador-estado';
import { type OpcionFin, fechaCorta, tasaDe } from '@/lib/financiamiento-reglas';

export function CotizadorPropiedad({ p, opciones, tipoCambio, inicial, estudio }: {
  p: PropiedadCot; opciones: OpcionFin[]; tipoCambio: number; inicial: EstadoCot; estudio: EstudioCot;
}) {
  const [e, setE] = useState<EstadoCot>(inicial);
  const [aviso, setAviso] = useState('');
  const conNegocio = p.m2 != null && p.m2 > 0;
  const m = p.moneda;
  const otra = m === 'US$' ? 'Q' : 'US$';
  const set = (c: Partial<EstadoCot>) => setE((a) => ajustar({ ...a, ...c }, opciones, m));
  const fin = financiamientoDe(e, opciones, m);

  const dinero = useCallback((x: number, dec = 0) => `${m} ${fmt(x, dec)}`, [m]);
  const equivalente = useCallback((x: number) => `≈ ${otra} ${fmt(m === 'US$' ? x * tipoCambio : x / tipoCambio)}`, [m, otra, tipoCambio]);

  const enganchePct = fin.tipo === 'contado' ? 100 : e.enganchePct;
  const enganche = enganchePct == null ? null : (p.precio * enganchePct) / 100;

  async function copiarLink() {
    const url = `${location.origin}/propiedad/${p.id}/cotizar?${paramsDesdeEstado(e)}`;
    try { await navigator.clipboard.writeText(url); setAviso('Link copiado'); }
    catch { window.prompt('Copie el link:', url); }
    setTimeout(() => setAviso(''), 2000);
  }

  const descFin = useMemo(() => {
    if (fin.tipo === 'banco' && fin.opcion) return `${fin.opcion.entidad}, ${fin.opcion.producto}, al ${fmt(fin.tasa ?? 0, 2)} % a ${e.anios} años`;
    if (fin.tipo === 'contado') return 'pago de contado';
    return `un préstamo privado al ${e.tasaPrivada ?? '?'} % a ${e.anios} años`;
  }, [fin, e.anios, e.tasaPrivada]);

  return (
    <main className="wrap" style={{ padding: '40px 28px 60px' }}>
      <div className="eyebrow">Cotizador · {p.tipo} en {p.zona}</div>
      <h1 className="serif" style={{ fontSize: 'clamp(32px,4.2vw,48px)', fontWeight: 500, margin: '8px 0 20px', lineHeight: 1.05 }}>Calcule su compra</h1>

      <section className="box cz-fijos">
        <div><div className="eyebrow">Precio de la propiedad</div><div className="serif cz-dato">{dinero(p.precio)}</div><div className="muted" style={{ fontSize: 13 }}>{equivalente(p.precio)}</div></div>
        <div><div className="eyebrow">Construcción</div><div className="serif cz-dato">{p.m2 ? `${fmt(p.m2)} m²` : '—'}</div></div>
        <div><div className="eyebrow">Precio por m²</div><div className="serif cz-dato">{p.m2 ? dinero(p.precio / p.m2) : '—'}</div></div>
        <div className="muted" style={{ fontSize: 12.5, alignSelf: 'end' }}>Estos datos son de la propiedad y no se pueden cambiar.</div>
      </section>

      <div className="seg" style={{ margin: '22px 0' }}>
        <button type="button" className={e.tab === 'vivir' ? 'on' : ''} onClick={() => set({ tab: 'vivir' })}>Para vivir</button>
        {conNegocio && <button type="button" className={e.tab === 'negocio' ? 'on' : ''} onClick={() => set({ tab: 'negocio' })}>Como negocio</button>}
      </div>

      <section className="box" style={{ marginBottom: 24 }}>
        <div className="fields">
          <div className="field">
            <label className="lbl">¿Cómo va a financiar?</label>
            <select className="inp" value={e.fin} onChange={(ev) => set({ fin: ev.target.value })}>
              {opciones.map((o) => <option key={o.id} value={`b${o.id}`}>{o.entidad} · {o.producto} · {fmt(tasaDe(o, m) ?? 0, 2)} %</option>)}
              <option value="privado">Préstamo privado, financiera o cooperativa</option>
              <option value="contado">Pago al contado</option>
            </select>
          </div>

          {p.tipo === 'Local u oficina' && (
            <div className="field note-box">Los bancos cotizan locales y oficinas caso por caso, normalmente con tasa mayor que la de vivienda. Use el promedio del sistema como referencia o escriba la tasa que le ofrecieron.</div>
          )}

          {fin.tipo === 'banco' && fin.opcion && (
            <>
              <div className="field">
                <div className="cz-fija"><span><b>Tasa {fmt(fin.tasa ?? 0, 2)} % anual</b></span><span>Cuota {fin.tipoCuota === 'fija' ? 'fija' : 'decreciente'}</span><span className="muted">fijas, las define el banco</span></div>
              </div>
              <Campo half etiqueta="Plazo" sufijo={`años, hasta ${fin.maxAnios}`} valor={e.anios} onCambio={(v) => set({ anios: v })} min={1} max={fin.maxAnios} paso={1} />
              <Campo half etiqueta="Enganche" sufijo={`%, desde ${fmt(fin.minEnganchePct, 0)} %`} valor={e.enganchePct} onCambio={(v) => set({ enganchePct: v })} min={fin.minEnganchePct} max={99} paso={1}
                sliderMin={fin.minEnganchePct} sliderMax={90} ayuda={enganche != null ? `Enganche: ${dinero(enganche)}` : undefined} />
              <div className="field muted" style={{ fontSize: 13.5, lineHeight: 1.6 }}>
                Tasa publicada por {fin.opcion.entidad}, verificada el {fechaCorta(fin.opcion.verificado)}. La tasa final la define el banco según su perfil.
                {fin.opcion.nota && <div>{fin.opcion.nota}</div>}
                {fin.opcion.incluyeSeguros && <div>La tasa incluye seguros.</div>}
                {fin.opcion.fuenteUrl && /^https?:\/\//.test(fin.opcion.fuenteUrl) && <div><a href={fin.opcion.fuenteUrl} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'underline' }}>Ver la fuente de la tasa</a></div>}
              </div>
            </>
          )}

          {fin.tipo === 'privado' && (
            <>
              <Campo half etiqueta="Tasa de interés anual" sufijo="%" valor={e.tasaPrivada} onCambio={(v) => set({ tasaPrivada: v })} min={0} max={40} paso={0.25} sliderMax={25} />
              <div className="field half">
                <label className="lbl">Tipo de cuota</label>
                <div className="seg">
                  <button type="button" className={e.cuotaPrivada === 'fija' ? 'on' : ''} onClick={() => set({ cuotaPrivada: 'fija' })}>Fija</button>
                  <button type="button" className={e.cuotaPrivada === 'decreciente' ? 'on' : ''} onClick={() => set({ cuotaPrivada: 'decreciente' })}>Decreciente</button>
                </div>
              </div>
              <Campo half etiqueta="Plazo" sufijo="años" valor={e.anios} onCambio={(v) => set({ anios: v })} min={1} max={30} paso={1} />
              <Campo half etiqueta="Enganche" sufijo="%" valor={e.enganchePct} onCambio={(v) => set({ enganchePct: v })} min={0} max={99} paso={1} sliderMax={90} ayuda={enganche != null ? `Enganche: ${dinero(enganche)}` : undefined} />
            </>
          )}

          {fin.tipo === 'contado' && (
            <div className="field muted">Sin crédito: usted paga {dinero(p.precio)} y no hay cuota.</div>
          )}
        </div>
      </section>

      {e.tab === 'vivir' || !conNegocio
        ? <Vivir p={p} e={e} set={set} fin={fin} dinero={dinero} equivalente={equivalente} descFin={descFin} copiarLink={copiarLink} aviso={aviso} />
        : <Negocio p={p} e={e} set={set} fin={fin} dinero={dinero} descFin={descFin} copiarLink={copiarLink} aviso={aviso} tipoCambio={tipoCambio} estudio={estudio} />}
    </main>
  );
}
