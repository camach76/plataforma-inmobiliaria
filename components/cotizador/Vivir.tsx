'use client';
import { useMemo, useState } from 'react';
import { Grafica } from '@/components/panel/Grafica';
import { fmt, mesTexto, type PropiedadCot } from '@/components/cotizador/util';
import { type EstadoCot, type Financiamiento } from '@/lib/cotizador-estado';
import { cotizarCuotas } from '@/lib/cuotas';
import { enlaceWhatsApp } from '@/lib/formato';

export function Vivir({ p, e, set, fin, dinero, equivalente, descFin, copiarLink, aviso }: {
  p: PropiedadCot; e: EstadoCot; set: (c: Partial<EstadoCot>) => void; fin: Financiamiento;
  dinero: (x: number, dec?: number) => string; equivalente: (x: number) => string; descFin: string; copiarLink: () => void; aviso: string;
}) {
  const [verMeses, setVerMeses] = useState(false);
  const contado = fin.tipo === 'contado';

  const { c, error } = useMemo(() => {
    if (contado) return { c: null, error: '' };
    try {
      return { c: cotizarCuotas({ precio: p.precio, enganchePct: e.enganchePct ?? NaN, tasaAnual: fin.tasa ?? NaN, anios: e.anios ?? NaN, inicio: `${e.inicio}-01`, tipoCuota: fin.tipoCuota }), error: '' };
    } catch { return { c: null, error: 'Revise los valores marcados: hay alguno vacío o fuera del rango permitido.' }; }
  }, [contado, p.precio, e.enganchePct, e.anios, e.inicio, fin.tasa, fin.tipoCuota]);

  const etiquetas = useMemo(() => (c ? c.porAnio.map((a) => String(a.anio)) : []), [c]);
  const series = useMemo(() => (c ? [
    { label: 'Capital', data: c.porAnio.map((a) => Math.round(a.capital)), color: '#257de0' },
    { label: 'Intereses', data: c.porAnio.map((a) => Math.round(a.interes)), color: '#f47230' },
  ] : []), [c]);
  const formatoEje = useMemo(() => (x: number) => fmt(x), []);

  const cuotaFija = c != null && fin.tipoCuota === 'fija';
  const wa = c ? [
    `Hola, quisiera avanzar con esta cotización (${p.tipo} en ${p.zona}, ref. ${p.id}):`,
    `• Precio: ${dinero(p.precio)}`,
    `• Enganche: ${dinero(c.enganche)} (${fmt(e.enganchePct ?? 0, 1)} %)`,
    `• Financiamiento: ${descFin}`,
    cuotaFija ? `• Cuota mensual: ${dinero(c.primeraCuota, 2)}` : `• Primera cuota: ${dinero(c.primeraCuota, 2)} · Última: ${dinero(c.ultimaCuota, 2)}`,
  ].join('\n') : contado ? `Hola, me interesa comprar de contado (${p.tipo} en ${p.zona}, ref. ${p.id}) en ${dinero(p.precio)}.` : '';

  return (
    <>
      {!contado && (
        <section className="box" style={{ marginBottom: 24 }}>
          <div className="field">
            <label className="lbl">Mes del primer pago</label>
            <input className="inp" type="month" style={{ maxWidth: 240 }} value={e.inicio} onChange={(ev) => ev.target.value && set({ inicio: ev.target.value })} />
          </div>
        </section>
      )}

      <div className="cz-grid">
        <div className="cz-res">
          {contado && (
            <div className="box cz-hero">
              <div className="eyebrow">Pago al contado</div>
              <div className="cz-big">{dinero(p.precio)}</div>
              <div className="muted">{equivalente(p.precio)} · no hay cuota mensual</div>
            </div>
          )}
          {!contado && !c && <div className="box"><b>{error}</b></div>}
          {c && (
            <>
              <div className="box cz-hero">
                <div className="eyebrow">{cuotaFija ? 'Su cuota mensual (fija)' : 'Su primera cuota (la más alta)'}</div>
                <div className="cz-big">{dinero(c.primeraCuota, 2)}</div>
                <div className="muted">{equivalente(c.primeraCuota)} · desde {mesTexto(`${e.inicio}-01`)}</div>
                {!cuotaFija && (
                  <>
                    <div className="cz-sep" />
                    <div className="eyebrow">Última cuota</div>
                    <div className="cz-big" style={{ fontSize: 34 }}>{dinero(c.ultimaCuota, 2)}</div>
                    <div className="muted">{equivalente(c.ultimaCuota)} · {mesTexto(c.tabla[c.tabla.length - 1].mes)}</div>
                    <div className="muted" style={{ fontSize: 13, marginTop: 8 }}>La cuota baja cada mes porque el capital se abona parejo y los intereses se cobran sobre el saldo.</div>
                  </>
                )}
              </div>
              <div className="box">
                <table className="tech"><tbody>
                  <tr><td>Precio</td><td><b>{dinero(c.precio)}</b><span className="cz-eq">{equivalente(c.precio)}</span></td></tr>
                  <tr><td>Enganche ({fmt(e.enganchePct ?? 0, 1)} %)</td><td>{dinero(c.enganche)}<span className="cz-eq">{equivalente(c.enganche)}</span></td></tr>
                  <tr><td>Monto financiado</td><td>{dinero(c.financiado)}<span className="cz-eq">{equivalente(c.financiado)}</span></td></tr>
                  {!cuotaFija && <tr><td>Abono fijo a capital (mensual)</td><td>{dinero(c.abonoCapital, 2)}</td></tr>}
                  <tr><td>Total de intereses</td><td>{dinero(c.totalIntereses)}<span className="cz-eq">{equivalente(c.totalIntereses)}</span></td></tr>
                  <tr><td>Total pagado (enganche + cuotas)</td><td><b>{dinero(c.totalPagado)}</b><span className="cz-eq">{equivalente(c.totalPagado)}</span></td></tr>
                </tbody></table>
              </div>
            </>
          )}
          <div className="cz-acciones">
            <a className="btn" target="_blank" rel="noopener noreferrer" href={enlaceWhatsApp(wa)}>Enviar esta cotización por WhatsApp</a>
            <button type="button" className="btn ghost" onClick={copiarLink}>{aviso || 'Copiar link'}</button>
          </div>
        </div>

        {c && (
          <section className="box">
            <h3>Capital e intereses por año</h3>
            <div className="sub">Lo que pagaría cada año, separado en capital e intereses.</div>
            <div className="legend"><span><i style={{ background: '#257de0' }} />Capital</span><span><i style={{ background: '#f47230' }} />Intereses</span></div>
            <Grafica etiquetas={etiquetas} series={series} apilada formato={formatoEje} alto={300} />
          </section>
        )}
      </div>

      {c && (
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
                <thead><tr><th>#</th><th>Mes</th><th>Capital</th><th>Interés</th><th>Cuota</th><th>Saldo</th></tr></thead>
                <tbody>{c.tabla.map((f) => (
                  <tr key={f.numero}><td>{f.numero}</td><td>{mesTexto(f.mes)}</td><td>{dinero(f.capital, 2)}</td><td>{dinero(f.interes, 2)}</td><td><b>{dinero(f.cuota, 2)}</b></td><td>{dinero(f.saldo, 2)}</td></tr>
                ))}</tbody>
              </table>
            </div>
          )}
        </section>
      )}
      <p className="muted" style={{ marginTop: 30, fontSize: 13 }}>Cotización de referencia. No es una oferta de crédito; tasa, plazo y condiciones sujetos a aprobación.</p>
    </>
  );
}
