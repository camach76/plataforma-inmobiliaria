'use client';
import { useMemo } from 'react';
import { Grafica } from '@/components/panel/Grafica';
import { fmt, mesTexto, type PropiedadCot } from '@/components/cotizador/util';
import { type EstadoCot, type Financiamiento } from '@/lib/cotizador-estado';
import { cotizarCuotas } from '@/lib/cuotas';
import { filasAnuales, filasMensuales } from '@/lib/tabla-pagos';
import { enlaceWhatsApp } from '@/lib/formato';

export function Vivir({ p, e, set, fin, dinero, descFin, copiarLink, aviso, botonBanco }: {
  p: PropiedadCot; e: EstadoCot; set: (c: Partial<EstadoCot>) => void; fin: Financiamiento;
  dinero: (x: number, dec?: number) => string; descFin: string; copiarLink: () => void; aviso: string;
  botonBanco?: React.ReactNode; // "Precalificarme con este banco"
}) {
  const contado = fin.tipo === 'contado';

  const { c, error } = useMemo(() => {
    if (contado) return { c: null, error: '' };
    try {
      return { c: cotizarCuotas({ precio: p.precio, enganchePct: e.enganchePct ?? NaN, tasaAnual: fin.tasa ?? NaN, anios: e.anios ?? NaN, inicio: `${e.inicio}-01`, tipoCuota: fin.tipoCuota }), error: '' };
    } catch { return { c: null, error: 'Revise los valores marcados: hay alguno vacío o fuera del rango permitido.' }; }
  }, [contado, p.precio, e.enganchePct, e.anios, e.inicio, fin.tasa, fin.tipoCuota]);

  const etiquetas = useMemo(() => (c ? c.porAnio.map((a) => String(a.anio)) : []), [c]);
  const series = useMemo(() => (c ? [
    { label: 'Capital', data: c.porAnio.map((a) => Math.round(a.capital)), color: '#1B7A6E' },
    { label: 'Intereses', data: c.porAnio.map((a) => Math.round(a.interes)), color: '#B5651D' },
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
              <div className="muted">No hay cuota mensual</div>
            </div>
          )}
          {!contado && !c && <div className="box"><b>{error}</b></div>}
          {c && (
            <>
              <div className="box cz-hero">
                <div className="eyebrow">{cuotaFija ? 'Su cuota mensual (fija)' : 'Su primera cuota (la más alta)'}</div>
                <div className="cz-big">{dinero(c.primeraCuota, 2)}</div>
                <div className="muted">Desde {mesTexto(`${e.inicio}-01`)}</div>
                {!cuotaFija && (
                  <>
                    <div className="cz-sep" />
                    <div className="eyebrow">Última cuota</div>
                    <div className="cz-big" style={{ fontSize: 34 }}>{dinero(c.ultimaCuota, 2)}</div>
                    <div className="muted">{mesTexto(c.tabla[c.tabla.length - 1].mes)}</div>
                    <div className="muted" style={{ fontSize: 13, marginTop: 8 }}>La cuota baja cada mes porque el capital se abona parejo y los intereses se cobran sobre el saldo.</div>
                  </>
                )}
              </div>
              <div className="box">
                <table className="tech"><tbody>
                  <tr><td>Precio</td><td><b>{dinero(c.precio)}</b></td></tr>
                  <tr><td>Enganche ({fmt(e.enganchePct ?? 0, 1)} %)</td><td>{dinero(c.enganche)}</td></tr>
                  <tr><td>Monto financiado</td><td>{dinero(c.financiado)}</td></tr>
                  {!cuotaFija && <tr><td>Abono fijo a capital (mensual)</td><td>{dinero(c.abonoCapital, 2)}</td></tr>}
                </tbody></table>
              </div>
            </>
          )}
          <div className="cz-acciones">
            <a className="btn" target="_blank" rel="noopener noreferrer" href={enlaceWhatsApp(wa)}>Enviar esta cotización por WhatsApp</a>
            <button type="button" className="btn ghost" onClick={copiarLink}>{aviso || 'Copiar link'}</button>
          </div>
          {botonBanco}
        </div>

        {c && (
          <section className="box">
            <h3>Capital e intereses por año</h3>
            <div className="sub">Lo que pagaría cada año, separado en capital e intereses.</div>
            <div className="legend"><span><i style={{ background: '#1B7A6E' }} />Capital</span><span><i style={{ background: '#B5651D' }} />Intereses</span></div>
            <Grafica etiquetas={etiquetas} series={series} apilada formato={formatoEje} alto={300} />
          </section>
        )}
      </div>

      {c && <TablasPagos c={c} dinero={dinero} />}
      <p className="muted" style={{ marginTop: 30, fontSize: 13 }}>Cotización de referencia. No es una oferta de crédito; tasa, plazo y condiciones sujetos a aprobación.</p>
    </>
  );
}

function TablasPagos({ c, dinero }: { c: NonNullable<ReturnType<typeof cotizarCuotas>>; dinero: (x: number, dec?: number) => string }) {
  const meses = useMemo(() => filasMensuales(c), [c]);
  const anios = useMemo(() => filasAnuales(c), [c]);
  return (
    <>
      <section style={{ marginTop: 24 }}>
        <h3 style={{ margin: '0 0 10px' }}>Pagos mes a mes</h3>
        <div className="cz-pagos" tabIndex={0} aria-label="Tabla de pagos mes a mes">
          <table className="data">
            <thead><tr><th>No. de pago</th><th>Cuota total</th><th>Abono a capital</th><th>Intereses</th><th>Saldo</th></tr></thead>
            <tbody>
              {meses.map((f) => f.numero == null ? (
                <tr key="inicial" className="cz-inicial"><td><b>Saldo inicial</b></td><td>—</td><td>—</td><td>—</td><td><b>{dinero(f.saldo, 2)}</b></td></tr>
              ) : (
                <tr key={f.numero}><td>{f.numero}<span className="cz-eq">{mesTexto(f.mes!)}</span></td><td><b>{dinero(f.cuota!, 2)}</b></td><td>{dinero(f.capital!, 2)}</td><td>{dinero(f.interes!, 2)}</td><td>{dinero(f.saldo, 2)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section style={{ marginTop: 24 }}>
        <h3 style={{ margin: '0 0 10px' }}>Resumen por año</h3>
        <div className="cz-scroll">
          <table className="data">
            <thead><tr><th>Año</th><th>Cuota total</th><th>Abono a capital</th><th>Intereses</th><th>Saldo al final del año</th></tr></thead>
            <tbody>{anios.map((a) => <tr key={a.anio}><td>{a.anio}</td><td><b>{dinero(a.cuota, 2)}</b></td><td>{dinero(a.capital, 2)}</td><td>{dinero(a.interes, 2)}</td><td>{dinero(a.saldo, 2)}</td></tr>)}</tbody>
          </table>
        </div>
      </section>
    </>
  );
}
