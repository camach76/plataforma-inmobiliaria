'use client';
import { useCallback, useMemo, useState } from 'react';
import { Grafica } from '@/components/panel/Grafica';
import { cotizar } from '@/lib/cotizador';
import { paramsDesdeEstado, type EstadoCotizador } from '@/lib/cotizador-url';
import { enlaceWhatsApp } from '@/lib/formato';

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const mesTexto = (m: string) => `${MESES[Number(m.slice(5, 7)) - 1]} ${m.slice(0, 4)}`;
const fmt = (n: number, dec = 0) => n.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });

function Campo({ etiqueta, valor, onCambio, min, max, paso, sufijo, ayuda, sliderMin, sliderMax }: {
  etiqueta: string; valor: number | null; onCambio: (v: number | null) => void;
  min: number; max: number; paso: number; sufijo?: string; ayuda?: string; sliderMin?: number; sliderMax?: number;
}) {
  const sMin = sliderMin ?? min, sMax = sliderMax ?? max;
  const fuera = valor != null && (valor < min || valor > max);
  return (
    <div className={'field' + (fuera ? ' bad' : '')}>
      <label className="lbl">{etiqueta}{sufijo ? <span className="muted"> ({sufijo})</span> : null}</label>
      <input className="inp" type="number" inputMode="decimal" min={min} max={max} step={paso}
        value={valor ?? ''} onChange={(e) => onCambio(e.target.value === '' ? null : Number(e.target.value))} />
      <input type="range" className="cz-range" min={sMin} max={sMax} step={paso}
        value={valor == null ? sMin : Math.min(Math.max(valor, sMin), sMax)}
        onChange={(e) => onCambio(Number(e.target.value))} aria-label={etiqueta} />
      {ayuda && <div className="muted" style={{ fontSize: 12.5 }}>{ayuda}</div>}
    </div>
  );
}

export function Cotizador({ inicial, tipoCambio }: { inicial: EstadoCotizador; tipoCambio: number }) {
  const [e, setE] = useState<EstadoCotizador>(inicial);
  const [verMeses, setVerMeses] = useState(false);
  const [aviso, setAviso] = useState('');
  const set = (cambio: Partial<EstadoCotizador>) => setE((a) => ({ ...a, ...cambio }));

  const m = e.moneda;
  const otra = m === 'US$' ? 'Q' : 'US$';
  const f = m === 'Q' ? tipoCambio : 1; // para escalar deslizadores
  const dinero = useCallback((x: number, dec = 0) => `${m} ${fmt(x, dec)}`, [m]);
  const equivalente = (x: number) => `≈ ${otra} ${fmt(m === 'US$' ? x * tipoCambio : x / tipoCambio)}`;
  const formatoEje = useCallback((x: number) => fmt(x), []);

  const { c, error } = useMemo(() => {
    try {
      const renta = e.rentaPorMetro && e.rentaPorMetro > 0 && e.metros ? e.rentaPorMetro : undefined;
      const r = cotizar({
        ...(e.modo === 'total' ? { precio: e.precio ?? NaN } : { metros: e.metros ?? NaN, precioPorMetro: e.precioPorMetro ?? NaN }),
        metros: e.metros ?? undefined,
        enganchePct: e.enganchePct ?? 0, tasaAnual: e.tasaAnual ?? NaN, anios: e.anios ?? NaN,
        inicio: `${e.inicio}-01`, rentaPorMetro: renta,
      });
      return { c: r, error: '' };
    } catch (x) {
      return { c: null, error: (x as Error).message.startsWith('Valor fuera de rango') || (x as Error).message.startsWith('El enganche')
        ? 'Revise los valores marcados: hay alguno vacío o fuera del rango permitido.' : 'No se pudo calcular con estos valores.' };
    }
  }, [e]);

  const etiquetas = useMemo(() => (c ? c.porAnio.map((a) => String(a.anio)) : []), [c]);
  const series = useMemo(() => (c ? [
    { label: 'Capital', data: c.porAnio.map((a) => Math.round(a.capital)), color: '#257de0' },
    { label: 'Intereses', data: c.porAnio.map((a) => Math.round(a.interes)), color: '#f47230' },
  ] : []), [c]);

  function cambiarMoneda(nueva: 'US$' | 'Q') {
    if (nueva === m) return;
    const k = nueva === 'Q' ? tipoCambio : 1 / tipoCambio;
    const conv = (v: number | null, dec = 0) => (v == null ? null : Number((v * k).toFixed(dec)));
    set({ moneda: nueva, precioPorMetro: conv(e.precioPorMetro, 2), precio: conv(e.precio), rentaPorMetro: conv(e.rentaPorMetro, 2) });
  }

  const resumenWa = c ? [
    'Hola, quisiera avanzar con esta cotización de compra:',
    `• Precio: ${dinero(c.precio)}`,
    `• Enganche: ${dinero(c.enganche)} (${fmt(e.enganchePct ?? 0, 1)} %)`,
    `• Plazo: ${e.anios} años · Tasa: ${e.tasaAnual} % anual`,
    `• Primera cuota: ${dinero(c.primeraCuota, 2)}`,
    `• Última cuota: ${dinero(c.ultimaCuota, 2)}`,
  ].join('\n') : '';

  async function copiarLink() {
    const url = `${location.origin}/cotizador?${paramsDesdeEstado(e)}`;
    try { await navigator.clipboard.writeText(url); setAviso('Link copiado'); }
    catch { window.prompt('Copie el link:', url); }
    setTimeout(() => setAviso(''), 2000);
  }

  return (
    <main className="wrap" style={{ padding: '40px 28px 60px' }}>
      <div className="eyebrow">Cotizador</div>
      <h1 className="serif" style={{ fontSize: 'clamp(34px,4.5vw,52px)', fontWeight: 500, margin: '8px 0 6px', lineHeight: 1.05 }}>Calcule su compra con financiamiento</h1>
      <p style={{ color: 'var(--ink-2)', maxWidth: 620, margin: '0 0 28px' }}>Mueva los valores y vea al instante cuánto pagaría cada mes. No se guarda nada.</p>

      <div className="cz-grid">
        <section className="box">
          <div className="fields">
            <div className="field half">
              <label className="lbl">Moneda</label>
              <div className="seg">
                {(['US$', 'Q'] as const).map((x) => <button key={x} type="button" className={m === x ? 'on' : ''} onClick={() => cambiarMoneda(x)}>{x === 'US$' ? 'Dólares (US$)' : 'Quetzales (Q)'}</button>)}
              </div>
            </div>
            <div className="field half">
              <label className="lbl">Indicar el precio como</label>
              <div className="seg">
                <button type="button" className={e.modo === 'metro' ? 'on' : ''} onClick={() => set({ modo: 'metro', precio: e.precio })}>Precio por m²</button>
                <button type="button" className={e.modo === 'total' ? 'on' : ''} onClick={() => set({ modo: 'total' })}>Precio total</button>
              </div>
            </div>

            <Campo etiqueta="Metros cuadrados" sufijo={e.modo === 'total' ? 'solo para comparar con la renta' : 'm²'} valor={e.metros} onCambio={(v) => set({ metros: v })} min={1} max={100000} paso={10} sliderMin={10} sliderMax={3000} />
            {e.modo === 'metro'
              ? <Campo etiqueta="Precio por m²" sufijo={m} valor={e.precioPorMetro} onCambio={(v) => set({ precioPorMetro: v })} min={1} max={1e6} paso={Math.round(50 * f)} sliderMin={Math.round(100 * f)} sliderMax={Math.round(10000 * f)}
                  ayuda={e.metros && e.precioPorMetro ? `Precio total: ${dinero(e.metros * e.precioPorMetro)}` : undefined} />
              : <Campo etiqueta="Precio total" sufijo={m} valor={e.precio} onCambio={(v) => set({ precio: v })} min={1000} max={1e10} paso={Math.round(5000 * f)} sliderMin={Math.round(20000 * f)} sliderMax={Math.round(5000000 * f)} />}
            <Campo etiqueta="Enganche" sufijo="%" valor={e.enganchePct} onCambio={(v) => set({ enganchePct: v })} min={0} max={99} paso={1} sliderMax={90} />
            <Campo etiqueta="Tasa de interés anual" sufijo="%" valor={e.tasaAnual} onCambio={(v) => set({ tasaAnual: v })} min={0} max={40} paso={0.25} sliderMax={25} />
            <Campo etiqueta="Plazo" sufijo="años" valor={e.anios} onCambio={(v) => set({ anios: v })} min={1} max={30} paso={1} />
            <div className="field">
              <label className="lbl">Mes del primer pago</label>
              <input className="inp" type="month" value={e.inicio} onChange={(ev) => ev.target.value && set({ inicio: ev.target.value })} />
            </div>
            <Campo etiqueta="Renta por m² al mes (opcional)" sufijo={m} valor={e.rentaPorMetro} onCambio={(v) => set({ rentaPorMetro: v })} min={0} max={10000} paso={m === 'Q' ? 5 : 0.5} sliderMax={m === 'Q' ? 450 : 60}
              ayuda="Sirve para comparar la cuota con lo que rentaría la propiedad. Déjelo vacío si no lo necesita." />
          </div>
        </section>

        <aside className="cz-res">
          {!c ? <div className="box"><b>{error}</b></div> : (
            <>
              <div className="box cz-hero">
                <div className="eyebrow">Su primera cuota (la más alta)</div>
                <div className="cz-big">{dinero(c.primeraCuota, 2)}</div>
                <div className="muted">{equivalente(c.primeraCuota)} · {mesTexto(`${e.inicio}-01`)}</div>
                <div className="cz-sep" />
                <div className="eyebrow">Última cuota</div>
                <div className="cz-big" style={{ fontSize: 34 }}>{dinero(c.ultimaCuota, 2)}</div>
                <div className="muted">{equivalente(c.ultimaCuota)} · {mesTexto(c.tabla[c.tabla.length - 1].mes)}</div>
                <div className="muted" style={{ fontSize: 13, marginTop: 8 }}>La cuota baja cada mes porque el capital se abona parejo y los intereses se cobran sobre el saldo.</div>
              </div>
              <div className="box">
                <table className="tech"><tbody>
                  <tr><td>Precio</td><td><b>{dinero(c.precio)}</b> <span className="muted">{equivalente(c.precio)}</span></td></tr>
                  <tr><td>Enganche ({fmt(e.enganchePct ?? 0, 1)} %)</td><td>{dinero(c.enganche)}</td></tr>
                  <tr><td>Monto financiado</td><td>{dinero(c.financiado)}</td></tr>
                  <tr><td>Abono fijo a capital (mensual)</td><td>{dinero(c.abonoCapital, 2)}</td></tr>
                  <tr><td>Total de intereses</td><td>{dinero(c.totalIntereses)}</td></tr>
                  <tr><td>Total pagado (enganche + cuotas)</td><td><b>{dinero(c.totalPagado)}</b></td></tr>
                  {c.rentaReferencia != null && <tr><td>Renta de referencia (mensual)</td><td>{dinero(c.rentaReferencia)} <span className="muted">· la primera cuota es {fmt((c.primeraCuota / c.rentaReferencia) * 100)} % de la renta</span></td></tr>}
                </tbody></table>
              </div>
              <div className="cz-acciones">
                <a className="btn" target="_blank" rel="noopener noreferrer" href={enlaceWhatsApp(resumenWa)}>Enviar esta cotización por WhatsApp</a>
                <button type="button" className="btn ghost" onClick={copiarLink}>{aviso || 'Copiar link'}</button>
              </div>
            </>
          )}
        </aside>
      </div>

      {c && (
        <>
          <section className="box" style={{ marginTop: 24 }}>
            <h3>Capital e intereses por año</h3>
            <div className="sub">Lo que pagaría cada año en {m}, separado en capital e intereses.</div>
            <div className="legend"><span><i style={{ background: '#257de0' }} />Capital</span><span><i style={{ background: '#f47230' }} />Intereses</span></div>
            <Grafica etiquetas={etiquetas} series={series} apilada formato={formatoEje} alto={300} />
          </section>

          <section style={{ marginTop: 24 }}>
            <h3 style={{ margin: '0 0 10px' }}>Resumen por año</h3>
            <div className="cz-scroll">
              <table className="data">
                <thead><tr><th>Año</th><th>Capital</th><th>Intereses</th><th>Total pagado</th></tr></thead>
                <tbody>{c.porAnio.map((a) => <tr key={a.anio}><td>{a.anio}</td><td>{dinero(a.capital)}</td><td>{dinero(a.interes)}</td><td><b>{dinero(a.total)}</b></td></tr>)}</tbody>
              </table>
            </div>
            <button type="button" className="btn ghost" style={{ marginTop: 14 }} onClick={() => setVerMeses((v) => !v)}>
              {verMeses ? 'Ocultar los pagos' : `Ver los ${c.meses} pagos`}
            </button>
            {verMeses && (
              <div className="cz-scroll" style={{ marginTop: 14, maxHeight: 480, overflowY: 'auto' }}>
                <table className="data">
                  <thead><tr><th>#</th><th>Mes</th><th>Días</th><th>Capital</th><th>Interés</th><th>Cuota</th><th>Saldo</th></tr></thead>
                  <tbody>{c.tabla.map((p) => (
                    <tr key={p.numero}><td>{p.numero}</td><td>{mesTexto(p.mes)}</td><td>{p.dias}</td><td>{dinero(p.capital, 2)}</td><td>{dinero(p.interes, 2)}</td><td><b>{dinero(p.cuota, 2)}</b></td><td>{dinero(p.saldo, 2)}</td></tr>
                  ))}</tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}

      <p className="muted" style={{ marginTop: 30, fontSize: 13 }}>Cotización de referencia. No es una oferta de crédito; tasa, plazo y condiciones sujetos a aprobación.</p>
    </main>
  );
}
