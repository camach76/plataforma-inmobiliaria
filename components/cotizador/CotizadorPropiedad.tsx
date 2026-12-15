'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Campo } from '@/components/cotizador/Campo';
import { Negocio } from '@/components/cotizador/Negocio';
import { Vivir } from '@/components/cotizador/Vivir';
import { type EstudioCot, type PropiedadCot, fmt } from '@/components/cotizador/util';
import { NotaCambio, useMoneda } from '@/components/Moneda';
import { BotonPrecalificar } from '@/components/precalificacion/Precalificacion';
import { compararOpciones } from '@/lib/comparar';
import { dineroEn } from '@/lib/cotizacion-moneda';
import { type EstadoCot, ajustar, cambiarMoneda, financiamientoDe, paramsDesdeEstado } from '@/lib/cotizador-estado';
import { type OpcionFin, fechaCorta, tasaDe } from '@/lib/financiamiento-reglas';
import { convertir, tcTexto } from '@/lib/moneda';

const NOMBRE = { Q: 'quetzales', 'US$': 'dólares' } as const;

export function CotizadorPropiedad({ p, opciones, inicial, estudio, mcEnUrl }: {
  p: PropiedadCot; opciones: OpcionFin[]; inicial: EstadoCot; estudio: EstudioCot;
  mcEnUrl: boolean; // la dirección ya trae la moneda del crédito (link compartido): se respeta
}) {
  const { vista, cambios, tc: tcInfo } = useMoneda();
  const tc = tcInfo.valor;
  const [e, setE] = useState<EstadoCot>(inicial);
  const [aviso, setAviso] = useState('');
  const conNegocio = p.m2 != null && p.m2 > 0;
  const mc = e.mc; // moneda del crédito; todo el cálculo va en ella
  // Un solo cambio de moneda para las dos pestañas: se convierten los valores que escribió el cliente.
  const tocoMoneda = useRef(mcEnUrl);
  const set = (c: Partial<EstadoCot>) => setE((a) => {
    const { mc: nueva, ...resto } = c;
    const base = nueva && nueva !== a.mc ? cambiarMoneda(a, nueva, tc) : a;
    return ajustar({ ...base, ...resto }, opciones);
  });
  // Si el visitante cambia Q / US$ en el encabezado, el cotizador completo pasa a esa moneda.
  const ultimoCambio = useRef(cambios);
  useEffect(() => {
    if (cambios === ultimoCambio.current) return;
    ultimoCambio.current = cambios;
    setE((a) => (a.mc === vista ? a : ajustar(cambiarMoneda(a, vista, tc), opciones)));
  }, [cambios, vista, tc, opciones]);
  // Al abrir, el crédito va en la moneda que el visitante ya eligió arriba (Q / US$), no en la de la propiedad.
  useEffect(() => {
    if (tocoMoneda.current) return;
    setE((a) => (a.mc === vista ? a : ajustar(cambiarMoneda(a, vista, tc), opciones)));
  }, [vista, tc, opciones]);
  const fin = financiamientoDe(e, opciones);

  // El banco que eligió se recuerda para la precalificación al agendar visita
  useEffect(() => {
    if (fin.tipo !== 'banco' || !fin.opcion) return;
    try { localStorage.setItem('inmobo-banco', fin.opcion.entidad); } catch { /* sin almacenamiento: no pasa nada */ }
  }, [fin.tipo, fin.opcion]);

  // La propiedad vista desde la moneda del crédito (el precio se convierte con el tipo de cambio del día).
  const pc: PropiedadCot = useMemo(() => ({ ...p, moneda: mc, precio: convertir(p.precio, p.moneda, mc, tc) }), [p, mc, tc]);

  const dinero = useCallback((x: number, dec = 0) => dineroEn(mc, x, dec), [mc]);

  const enganchePct = fin.tipo === 'contado' ? 100 : e.enganchePct;
  const enganche = enganchePct == null ? null : (pc.precio * enganchePct) / 100;

  const comparacion = useMemo(() => compararOpciones({
    opciones, precio: p.precio, monedaPrecio: p.moneda, vista: mc, tc, anios: e.anios ?? 20, enganchePct: e.enganchePct ?? 20, inicio: e.inicio,
  }), [opciones, p.precio, p.moneda, mc, tc, e.anios, e.enganchePct, e.inicio]);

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
        <div><div className="eyebrow">Precio de la propiedad</div><div className="serif cz-dato">{dinero(pc.precio)}</div></div>
        <div><div className="eyebrow">Construcción</div><div className="serif cz-dato">{p.m2 ? `${fmt(p.m2)} m²` : '—'}</div></div>
        <div><div className="eyebrow">Precio por m²</div><div className="serif cz-dato">{p.m2 ? dinero(pc.precio / p.m2) : '—'}</div></div>
        <div className="muted" style={{ fontSize: 12.5, alignSelf: 'end' }}>Estos datos son de la propiedad y no se pueden cambiar.
          {mc !== p.moneda && <div className="nota-tc">Precio convertido al tipo de cambio de hoy: Q{tcTexto(tc)} por US$1</div>}</div>
      </section>

      <div className="seg" style={{ margin: '22px 0' }}>
        <button type="button" className={e.tab === 'vivir' ? 'on' : ''} onClick={() => set({ tab: 'vivir' })}>Para vivir</button>
        {conNegocio && <button type="button" className={e.tab === 'negocio' ? 'on' : ''} onClick={() => set({ tab: 'negocio' })}>Como negocio</button>}
      </div>

      <section className="box" style={{ marginBottom: 24 }}>
        <div className="fields">
          <div className="field">
            <label className="lbl">Moneda del crédito</label>
            <div className="seg">
              <button type="button" className={mc === 'Q' ? 'on' : ''} onClick={() => { tocoMoneda.current = true; set({ mc: 'Q' }); }}>Quetzales</button>
              <button type="button" className={mc === 'US$' ? 'on' : ''} onClick={() => { tocoMoneda.current = true; set({ mc: 'US$' }); }}>Dólares</button>
            </div>
            {mc !== p.moneda && (
              <div className="muted" style={{ fontSize: 13.5, marginTop: 8 }}>
                La propiedad está en {NOMBRE[p.moneda]} y usted pide el crédito en {NOMBRE[mc]}: el precio se convierte con el tipo de cambio del Banguat. Para el crédito vale <b>{dinero(pc.precio)}</b>.
              </div>
            )}
            <div className="cz-aviso" style={{ marginTop: 8 }}>Si sus ingresos son en quetzales y su crédito en dólares, su cuota en quetzales sube cuando sube el dólar.</div>
          </div>

          <div className="field">
            <label className="lbl">¿Con qué banco quiere cotizar?</label>
            <select className="inp" value={e.fin} onChange={(ev) => set({ fin: ev.target.value })}>
              {opciones.map((o) => {
                const t = tasaDe(o, mc);
                return t == null
                  ? <option key={o.id} value={`b${o.id}`} disabled>{o.entidad} · {o.producto} — No ofrece este crédito en {NOMBRE[mc]}</option>
                  : <option key={o.id} value={`b${o.id}`}>{o.entidad} · {o.producto} · {fmt(t, 2)} %</option>;
              })}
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
              <Campo half etiqueta="Plazo" sufijo={`años, de 1 a ${fin.maxAnios}`} valor={e.anios} onCambio={(v) => set({ anios: v })} min={1} max={fin.maxAnios} paso={1}
                ayuda="El plazo máximo depende de la edad del comprador" />
              <Campo half etiqueta="Enganche" sufijo={`%, de ${fmt(fin.minEnganchePct, 0)} a 90`} valor={e.enganchePct} onCambio={(v) => set({ enganchePct: v })} min={fin.minEnganchePct} max={90} paso={1}
                avisoMin={`Los bancos piden al menos ${fmt(fin.minEnganchePct, 0)}% de enganche`} avisoMax="El enganche máximo es 90%"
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
              <Campo half etiqueta="Plazo" sufijo="años, de 1 a 30" valor={e.anios} onCambio={(v) => set({ anios: v })} min={1} max={30} paso={1} ayuda="El plazo máximo depende de la edad del comprador" />
              <Campo half etiqueta="Enganche" sufijo="%, de 15 a 90" valor={e.enganchePct} onCambio={(v) => set({ enganchePct: v })} min={15} max={90} paso={1} sliderMin={15} sliderMax={90}
                avisoMin="Los bancos piden al menos 15% de enganche" avisoMax="El enganche máximo es 90%" ayuda={enganche != null ? `Enganche: ${dinero(enganche)}` : undefined} />
            </>
          )}

          {fin.tipo === 'contado' && (
            <div className="field muted">Sin crédito: usted paga {dinero(pc.precio)} y no hay cuota.</div>
          )}
        </div>
      </section>

      {e.tab === 'vivir' || !conNegocio
        ? <Vivir p={pc} e={e} set={set} fin={fin} dinero={dinero} descFin={descFin} copiarLink={copiarLink} aviso={aviso}
          botonBanco={fin.tipo === 'banco' && fin.opcion ? <BotonPrecalificar propiedadId={p.id} banco={fin.opcion.entidad} /> : undefined} />
        : <Negocio p={pc} precioOriginal={p.precio} monedaOriginal={p.moneda} e={e} set={set} fin={fin} dinero={dinero} descFin={descFin} copiarLink={copiarLink} aviso={aviso} tipoCambio={tc} estudio={estudio} />}

      {comparacion.length > 0 && (
        <section className="box" style={{ marginTop: 24 }}>
          <h3>Ofertas de bancos del sistema</h3>
          <div className="sub">
            Todas las opciones de los bancos, en quetzales y en dólares, con el mismo precio, enganche y plazo que usted eligió (se ajustan al máximo y al mínimo de cada entidad).
            Las cuotas se ven en {NOMBRE[mc]}. De menor a mayor cuota.
          </div>
          <div className="tabla-scroll">
            <table className="data">
              <thead><tr><th>Entidad</th><th>Moneda del crédito</th><th>Tasa</th><th>Cuota mensual</th></tr></thead>
              <tbody>
                {comparacion.map((f) => (
                  <tr key={`${f.id}-${f.moneda}`}>
                    <td><b>{f.entidad}</b><div className="muted" style={{ fontSize: 12.5 }}>{f.producto} · {f.anios} años</div></td>
                    <td>{NOMBRE[f.moneda]}</td>
                    <td>{fmt(f.tasa, 2)} %</td>
                    <td><b>{mc} {fmt(f.cuota)}</b>{f.tipoCuota === 'decreciente' && <span className="cz-eq">primera cuota (decreciente)</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {(mc !== p.moneda || comparacion.some((f) => f.moneda !== mc)) && <NotaCambio siempre />}
        </section>
      )}
    </main>
  );
}
