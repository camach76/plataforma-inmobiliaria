'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef } from 'react';
import { NotaCambio } from '@/components/Moneda';
import { Campo } from '@/components/cotizador/Campo';
import { type EstudioCot, type PropiedadCot, fmt } from '@/components/cotizador/util';
import { type EstadoCot, type Financiamiento } from '@/lib/cotizador-estado';
import { enlaceWhatsApp } from '@/lib/formato';
import { convertir, type Moneda } from '@/lib/moneda';
import { analizarInversion, recomendarRenta, type EntradaInversion, type MercadoRenta } from '@/lib/inversion';
import { pedirEstudioRenta } from '@/lib/inversion/acciones';

const ETIQUETA = { rentable: 'Rentable', justo: 'Justo', 'no rentable': 'No se paga sola' } as const;
const COLOR = { rentable: ['var(--good-soft)', 'var(--good)'], justo: ['var(--warn-soft)', 'var(--warn)'], 'no rentable': ['#fbe4e2', '#b3261e'] } as const;

export function Negocio({ p, e, set, fin, dinero, descFin, copiarLink, aviso, tipoCambio, estudio }: {
  p: PropiedadCot; e: EstadoCot; set: (c: Partial<EstadoCot>) => void; fin: Financiamiento;
  dinero: (x: number, dec?: number) => string; descFin: string; copiarLink: () => void; aviso: string;
  tipoCambio: number; estudio: EstudioCot;
}) {
  const router = useRouter();
  const metros = p.m2 as number;
  const f = p.moneda === 'Q' ? tipoCambio : 1; // el estudio guarda dólares; p ya viene en la moneda del crédito
  const mc = p.moneda;
  const rm = e.rentaMon;
  const fR = rm === 'Q' ? tipoCambio : 1;
  const toR = (x: number) => convertir(x, mc, rm, tipoCambio); // del crédito a la moneda de la renta
  const toC = (x: number) => convertir(x, rm, mc, tipoCambio);
  const dR = (x: number, dec = 0) => `${rm} ${fmt(x, dec)}`;
  const cambiarMonedaRenta = (m: Moneda) => set({ rentaMon: m, rentaM2: e.rentaM2 != null ? Math.round(convertir(e.rentaM2, rm, m, tipoCambio) * 100) / 100 : null });

  // Pide el estudio la primera vez y, mientras se hace, revisa cada pocos segundos.
  const pedido = useRef(false);
  useEffect(() => {
    if (!pedido.current) { pedido.current = true; pedirEstudioRenta(p.id).catch(() => {}); }
  }, [estudio.estado, p.id]);
  useEffect(() => {
    if (estudio.estado === 'listo' || estudio.estado === 'error') return;
    let n = 0;
    const t = setInterval(() => { if (++n > 40) clearInterval(t); else router.refresh(); }, 6000);
    return () => clearInterval(t);
  }, [estudio.estado, router]);

  const mercado: MercadoRenta | null = useMemo(() => (
    estudio.estado === 'listo' && estudio.minM2Usd != null && estudio.maxM2Usd != null && estudio.medianaM2Usd != null
      ? { minM2: estudio.minM2Usd * f, maxM2: estudio.maxM2Usd * f, medianaM2: estudio.medianaM2Usd * f, comparables: estudio.comparables } : null
  ), [estudio, f]);

  const calc = useMemo(() => {
    try {
      if (fin.tasa == null || e.anios == null || e.mantenimiento == null || e.otros == null || e.mesesVacios == null || e.admPct == null || e.compraPct == null || e.plusvaliaPct == null || e.enganchePct == null)
        throw new Error('vacío');
      const base: EntradaInversion = {
        precio: p.precio, metros, enganche: fin.tipo === 'contado' ? p.precio : (p.precio * e.enganchePct) / 100,
        tasaAnual: fin.tasa, anios: e.anios, tipoCuota: fin.tipoCuota, mantenimiento: e.mantenimiento, otrosGastos: e.otros,
        vacanciaPct: (e.mesesVacios / 12) * 100, administracionPct: e.admPct, gastosCompraPct: e.compraPct, plusvaliaPct: e.plusvaliaPct, rentaM2: 0,
      };
      const rec = recomendarRenta(base, mercado);
      const rentaC = e.rentaM2 != null ? toC(e.rentaM2) : rec.rentaRecomendadaM2; // el cálculo siempre va en la moneda del crédito
      const renta = e.rentaM2 ?? toR(rec.rentaRecomendadaM2);
      return { a: analizarInversion({ ...base, rentaM2: rentaC }), rec, renta, base, error: '' };
    } catch { return { a: null, rec: null, renta: 0, base: null, error: 'Revise los valores marcados: hay alguno vacío o fuera del rango permitido.' }; }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.precio, metros, e, fin, mercado, rm, tipoCambio]);

  const { a, rec, renta, error } = calc;
  const topeRenta = useMemo(() => {
    if (!a || !rec) return 50 * fR;
    const t = Math.max(toR(a.rentaEquilibrioM2) * 1.8, toR(rec.rentaRecomendadaM2) * 1.5, toR(mercado?.maxM2 ?? 0) * 1.4, renta * 1.2, 10 * fR);
    return Math.ceil(Math.min(t, 10000));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [a, rec, mercado, renta, fR, rm, tipoCambio]);
  const pct = (x: number) => `${Math.max(0, Math.min(100, (x / topeRenta) * 100))}%`;

  const filaRes = (k: string, v: string, fuerte = false) => <tr key={k}><td>{k}</td><td>{fuerte ? <b>{v}</b> : v}</td></tr>;

  let wa = '';
  if (a && rec) {
    const alMes = rec.rentaRecomendadaM2 * metros;
    const quedan = a.flujoMensual >= 0 ? `le quedarían ${dinero(a.flujoMensual)} al mes` : `le faltarían ${dinero(-a.flujoMensual)} al mes`;
    const eng = fin.tipo === 'contado' ? 'pagando de contado' : `con enganche de ${dinero(p.precio * (e.enganchePct ?? 0) / 100)} y ${descFin}`;
    wa = [
      `Hola, quisiera avanzar con este análisis como negocio (${p.tipo} en ${p.zona}, ref. ${p.id}):`,
      `• Precio: ${dinero(p.precio)} (${fmt(metros)} m²)`,
      `• Financiamiento: ${fin.tipo === 'contado' ? 'de contado' : `${eng}`}`,
      `• Cuota: ${dinero(a.cuota)} · Gastos totales al mes: ${dinero(a.gastosMensuales)}`,
      `• Renta probada: ${dR(renta, 2)} por m² = ${dR(toR(a.rentaMensual))} al mes`,
      `• ${a.flujoMensual >= 0 ? 'Le queda' : 'Le falta'} al mes: ${dinero(Math.abs(a.flujoMensual))} · Retorno: ${fmt(a.retornoEfectivoPct, 1)} % al año`,
      `• Recomendación: rentar a ${dR(toR(rec.rentaRecomendadaM2), 2)} por m²`,
    ].join('\n');
  }

  return (
    <>
      <section className="box" style={{ marginBottom: 24 }}>
        <div className="fields">
          <div className="field">
            <label className="lbl">Moneda en que prueba la renta por m²</label>
            <div className="seg">
              <button type="button" className={rm === 'Q' ? 'on' : ''} onClick={() => cambiarMonedaRenta('Q')}>Quetzales</button>
              <button type="button" className={rm === 'US$' ? 'on' : ''} onClick={() => cambiarMonedaRenta('US$')}>Dólares</button>
            </div>
            {rm !== mc && (
              <>
                <div className="muted" style={{ fontSize: 13.5, marginTop: 8 }}>Su renta es en {rm === 'Q' ? 'quetzales' : 'dólares'} y su crédito en {mc === 'Q' ? 'quetzales' : 'dólares'}: la renta se convierte con el tipo de cambio del día antes de calcular el flujo.</div>
                <div className="cz-aviso" style={{ marginTop: 8 }}>Si sus ingresos son en quetzales y su crédito en dólares, su cuota en quetzales sube cuando sube el dólar.</div>
              </>
            )}
            <NotaCambio siempre />
          </div>
          <Campo half etiqueta="Mantenimiento mensual" sufijo={p.moneda} valor={e.mantenimiento} onCambio={(v) => set({ mantenimiento: v })} min={0} max={1e7} paso={Math.round(25 * f)} sliderMax={Math.round(3000 * f)} />
          <Campo half etiqueta="Otros gastos mensuales (IUSI, seguro…)" sufijo={p.moneda} valor={e.otros} onCambio={(v) => set({ otros: v })} min={0} max={1e7} paso={Math.round(25 * f)} sliderMax={Math.round(3000 * f)} />
          <Campo half etiqueta="Meses vacíos al año" sufijo="1 mes ≈ 8 %" valor={e.mesesVacios} onCambio={(v) => set({ mesesVacios: v })} min={0} max={10} paso={0.5} sliderMax={6} />
          <Campo half etiqueta="Administración" sufijo="% de la renta" valor={e.admPct} onCambio={(v) => set({ admPct: v })} min={0} max={90} paso={0.5} sliderMax={20} />
          <Campo half etiqueta="Gastos de compra" sufijo="% del precio: escrituras, impuestos…" valor={e.compraPct} onCambio={(v) => set({ compraPct: v })} min={0} max={90} paso={0.5} sliderMax={10} />
          <Campo half etiqueta="Plusvalía anual" sufijo="%" valor={e.plusvaliaPct} onCambio={(v) => set({ plusvaliaPct: v })} min={-50} max={50} paso={0.5} sliderMin={-5} sliderMax={15} />
        </div>
      </section>

      {!a || !rec ? <div className="box"><b>{error}</b></div> : (
        <>
          <section className="box cz-resumen">
            <div className="eyebrow">Nuestra recomendación</div>
            <p style={{ fontSize: 17, margin: '8px 0 12px', lineHeight: 1.55 }}>
              Si le interesa esta propiedad como negocio, nuestra recomendación es rentarla a <b>{dR(toR(rec.rentaRecomendadaM2), 2)} por m²</b> ({dR(toR(rec.rentaRecomendadaM2 * metros))} al mes).{' '}
              {fin.tipo === 'contado' ? 'Pagando de contado' : `Con enganche de ${dinero((p.precio * (e.enganchePct ?? 0)) / 100)} y ${descFin}`}, su cuota es {dinero(a.cuota)}, el mantenimiento {dinero(e.mantenimiento ?? 0)}{' '}
              y rentando a {dR(renta, 2)} por m² {a.flujoMensual >= 0 ? <>le quedarían <b>{dinero(a.flujoMensual)}</b> al mes</> : <>le faltarían <b>{dinero(-a.flujoMensual)}</b> al mes</>}, un retorno de <b>{fmt(a.retornoEfectivoPct, 1)} % al año</b>.
            </p>
            <EstudioTexto estudio={estudio} rec={rec.veredicto} dinero={dinero} engancheMercado={rec.engancheParaMercado} />
          </section>

          <section className="box" style={{ margin: '24px 0' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 8 }}>
              <label className="lbl" style={{ margin: 0, fontSize: 17 }}>Renta por m² que quiere probar</label>
              <div><span className="serif" style={{ fontSize: 34, fontWeight: 600 }}>{dR(renta, 2)}</span> <span className="muted">por m² · {dR(toR(a.rentaMensual))} al mes</span></div>
            </div>
            <div className="cz-marcas">
              {mercado && <div className="cz-banda" style={{ left: pct(toR(mercado.minM2)), width: `calc(${pct(toR(mercado.maxM2))} - ${pct(toR(mercado.minM2))})` }} title="Lo que se paga en la zona" />}
              <Marca x={pct(toR(a.rentaEquilibrioM2))} texto="Equilibrio" color="#b3261e" alto={0} />
              <Marca x={pct(toR(rec.rentaRecomendadaM2))} texto="Recomendada" color="var(--good)" alto={1} />
            </div>
            <input type="range" className="cz-range cz-grande" min={0} max={topeRenta} step={0.5} value={Math.min(renta, topeRenta)}
              onChange={(ev) => set({ rentaM2: Number(ev.target.value) })} aria-label="Renta por m² que quiere probar" />
            <div className="legend" style={{ marginTop: 10, flexWrap: 'wrap' }}>
              <span><i style={{ background: '#b3261e' }} />Equilibrio: {dR(toR(a.rentaEquilibrioM2), 2)} (se paga todo justo)</span>
              <span><i style={{ background: 'var(--good)' }} />Recomendada: {dR(toR(rec.rentaRecomendadaM2), 2)}</span>
              {mercado && <span><i style={{ background: '#d9c9a8' }} />Mercado de la zona: {dR(toR(mercado.minM2), 2)} a {dR(toR(mercado.maxM2), 2)}</span>}
            </div>
            {e.rentaM2 != null && <button type="button" className="btn ghost sm" style={{ marginTop: 10 }} onClick={() => set({ rentaM2: null })}>Volver a la renta recomendada</button>}
          </section>

          <div className="cz-grid">
            <div className="cz-res">
              <div className="box" style={{ background: COLOR[a.semaforo][0], borderColor: COLOR[a.semaforo][1] }}>
                <div className="eyebrow" style={{ color: COLOR[a.semaforo][1] }}>Resultado con {dR(renta, 2)} por m²</div>
                <div className="serif" style={{ fontSize: 40, fontWeight: 600, color: COLOR[a.semaforo][1], lineHeight: 1.1 }}>{ETIQUETA[a.semaforo]}</div>
                {a.semaforo === 'no rentable' && (
                  <p style={{ margin: '8px 0 0' }}>
                    {a.engancheNecesario != null
                      ? <>Para que {dR(renta, 2)} por m² cubra todo, el enganche tendría que ser <b>{dinero(a.engancheNecesario)}</b>.</>
                      : <>Con {dR(renta, 2)} por m² la renta no alcanza ni para cubrir el mantenimiento y los otros gastos.</>}
                  </p>
                )}
              </div>
              <div className="box">
                <table className="tech"><tbody>
                  {filaRes(fin.tipo === 'contado' ? 'Cuota' : fin.tipoCuota === 'fija' ? 'Cuota mensual' : 'Primera cuota', dinero(a.cuota))}
                  {filaRes('Mantenimiento', dinero(e.mantenimiento ?? 0))}
                  {filaRes('Otros gastos', dinero(e.otros ?? 0))}
                  {filaRes('Total de gastos al mes', dinero(a.gastosMensuales), true)}
                  {filaRes('Renta al mes', dinero(a.rentaMensual))}
                  {filaRes('Renta que realmente cobra (sin vacíos ni administración)', dinero(a.ingresoEfectivo))}
                  {filaRes(a.flujoMensual >= 0 ? 'Le queda al mes' : 'Le falta al mes', dinero(Math.abs(a.flujoMensual)), true)}
                  {filaRes('Retorno anual sobre su inversión', `${fmt(a.retornoEfectivoPct, 1)} %`, true)}
                  {filaRes('Su inversión inicial (enganche + gastos de compra)', dinero(a.inversionInicial))}
                  {filaRes('Años para recuperarla', a.recuperacionAnios == null ? 'No se recupera con esta renta' : `${fmt(a.recuperacionAnios, 1)} años`)}
                  {filaRes('Cap rate', `${fmt(a.capRatePct, 1)} %`)}
                  {filaRes('De la cuota, capital (patrimonio) en el año 1', a.porAnio[0].cuota > 0 ? `${fmt((a.porAnio[0].capital / a.porAnio[0].cuota) * 100)} % · ${dinero(a.porAnio[0].capital)}` : '—')}
                  {filaRes(`Valor estimado en ${e.anios} años`, dinero(a.valorFuturo))}
                </tbody></table>
              </div>
              <div className="cz-acciones">
                <a className="btn" target="_blank" rel="noopener noreferrer" href={enlaceWhatsApp(wa)}>Enviar por WhatsApp</a>
                <button type="button" className="btn ghost" onClick={copiarLink}>{aviso || 'Copiar link'}</button>
              </div>
            </div>

            <section>
              <h3 style={{ margin: '0 0 10px' }}>Año por año</h3>
              <div className="cz-scroll">
                <table className="data">
                  <thead><tr><th>Año</th><th>Intereses</th><th>Capital</th><th>Cuota</th><th>Renta</th><th>Gastos</th><th>Flujo</th></tr></thead>
                  <tbody>{a.porAnio.map((y) => (
                    <tr key={y.anio}><td>{y.anio}</td><td>{dinero(y.interes)}</td><td>{dinero(y.capital)}</td><td>{dinero(y.cuota)}</td><td>{dinero(y.renta)}</td><td>{dinero(y.gastos)}</td>
                      <td style={{ color: y.flujo < 0 ? '#b3261e' : 'var(--good)' }}><b>{dinero(y.flujo)}</b></td></tr>
                  ))}</tbody>
                </table>
              </div>
              <div className="muted" style={{ fontSize: 12.5, marginTop: 6 }}>Renta = lo que realmente cobra (ya sin meses vacíos ni administración). Gastos = cuota + mantenimiento + otros gastos.</div>
            </section>
          </div>
        </>
      )}
      <p className="muted" style={{ marginTop: 30, fontSize: 13 }}>Análisis de referencia. No es asesoría financiera ni oferta de crédito; tasas y condiciones sujetas a cada entidad.</p>
    </>
  );
}

function Marca({ x, texto, color, alto }: { x: string; texto: string; color: string; alto: number }) {
  return (
    <div className="cz-marca" style={{ left: x, borderColor: color, top: alto ? 0 : 18 }}>
      <span style={{ color }}>{texto}</span>
    </div>
  );
}

function EstudioTexto({ estudio, rec, dinero, engancheMercado }: { estudio: EstudioCot; rec: string; dinero: (x: number, d?: number) => string; engancheMercado: number | null }) {
  if (estudio.estado !== 'listo' && estudio.estado !== 'error') return <div className="muted">Estudiando el mercado de la zona… La calculadora ya funciona con la renta sugerida por los números; en un momento se actualiza.</div>;
  if (estudio.estado === 'error') return <div className="muted">No pudimos estudiar el mercado de la zona en este momento. La recomendación se basa solo en los números del negocio.</div>;
  return (
    <div style={{ fontSize: 14.5 }}>
      {estudio.frases.map((fr, i) => <p key={i} style={{ margin: '0 0 6px' }}>{fr}</p>)}
      <div className="muted" style={{ fontSize: 13 }}>
        {estudio.comparables === 0 ? 'No se encontraron anuncios de renta comparables.' : `Se encontraron ${estudio.comparables} anuncio${estudio.comparables > 1 ? 's' : ''} de renta comparable${estudio.comparables > 1 ? 's' : ''}.`}
        {estudio.comparables > 0 && estudio.comparables < 3 && ' Son pocos para fijar un precio de mercado, así que la recomendación usa los números del negocio.'}
        {rec === 'solo arriba del mercado' && engancheMercado != null && ` Ojo: para que se pague sola, el negocio necesita más renta de la que paga el mercado; a precio de mercado haría falta un enganche de ${dinero(engancheMercado)}.`}
      </div>
    </div>
  );
}
