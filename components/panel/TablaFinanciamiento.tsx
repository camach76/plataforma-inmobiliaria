'use client';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import type { OpcionAdmin } from '@/lib/financiamiento';
import { guardarOpcion } from '@/lib/panel/financiamiento-acciones';
import { useToast } from './Toast';

type Texto = { producto: string; tasaQ: string; tasaUsd: string; tipoCuota: 'fija' | 'decreciente'; plazo: string; enganche: string; seguros: boolean; aplicaA: string[]; nota: string; fuente: string; verificado: string; activo: boolean };
const aTexto = (o: OpcionAdmin): Texto => ({
  producto: o.producto, tasaQ: o.tasaQ == null ? '' : String(o.tasaQ), tasaUsd: o.tasaUsd == null ? '' : String(o.tasaUsd), tipoCuota: o.tipoCuota,
  plazo: String(o.plazoMaxAnios), enganche: String(o.enganchePct), seguros: o.incluyeSeguros, aplicaA: o.aplicaA, nota: o.nota ?? '', fuente: o.fuenteUrl ?? '', verificado: o.verificado, activo: o.activo,
});
const numONull = (s: string) => (s.trim() === '' ? null : Number(s));

function Fila({ o, aviso }: { o: OpcionAdmin; aviso: (t: string) => void }) {
  const [t, setT] = useState<Texto>(aTexto(o));
  const [pendiente, iniciar] = useTransition();
  const router = useRouter();
  const set = (c: Partial<Texto>) => setT((a) => ({ ...a, ...c }));
  const hoy = () => new Date(Date.now() - 6 * 3600 * 1000).toISOString().slice(0, 10); // fecha de Guatemala

  function guardar(extra: Partial<Texto> = {}) {
    const x = { ...t, ...extra };
    iniciar(async () => {
      const r = await guardarOpcion(o.id, {
        producto: x.producto, tasaQ: numONull(x.tasaQ), tasaUsd: numONull(x.tasaUsd), tipoCuota: x.tipoCuota, plazoMaxAnios: Number(x.plazo),
        enganchePct: Number(x.enganche), incluyeSeguros: x.seguros, aplicaA: x.aplicaA, nota: x.nota.trim() || null, fuenteUrl: x.fuente.trim() || null,
        verificado: x.verificado, activo: x.activo,
      });
      if (r.ok) { aviso('Guardado'); router.refresh(); } else aviso(r.error);
    });
  }
  const alternarCat = (c: string) => set({ aplicaA: t.aplicaA.includes(c) ? t.aplicaA.filter((x) => x !== c) : [...t.aplicaA, c] });

  return (
    <div className="box" style={{ marginBottom: 14, opacity: t.activo ? 1 : 0.65 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
        <div><b style={{ fontSize: 17 }}>{o.entidad}</b> <span className={`status ${t.activo ? 'st-pub' : 'st-off'}`}>{t.activo ? 'Activa' : 'Desactivada'}</span></div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn ghost sm" disabled={pendiente} onClick={() => { set({ activo: !t.activo }); guardar({ activo: !t.activo }); }}>{t.activo ? 'Desactivar' : 'Activar'}</button>
          <button className="btn sm" disabled={pendiente} onClick={() => guardar()}>Guardar cambios</button>
        </div>
      </div>
      <div className="fields" style={{ marginTop: 12 }}>
        <div className="field"><label className="lbl">Producto</label><input className="inp" value={t.producto} onChange={(e) => set({ producto: e.target.value })} /></div>
        <div className="field third"><label className="lbl">Tasa en Q (% anual)</label><input className="inp" type="number" step="0.01" min={0} max={40} value={t.tasaQ} onChange={(e) => set({ tasaQ: e.target.value })} placeholder="vacío = no ofrece" /></div>
        <div className="field third"><label className="lbl">Tasa en US$ (% anual)</label><input className="inp" type="number" step="0.01" min={0} max={40} value={t.tasaUsd} onChange={(e) => set({ tasaUsd: e.target.value })} placeholder="vacío = no ofrece" /></div>
        <div className="field third"><label className="lbl">Tipo de cuota</label>
          <select className="inp" value={t.tipoCuota} onChange={(e) => set({ tipoCuota: e.target.value as Texto['tipoCuota'] })}><option value="fija">Fija</option><option value="decreciente">Decreciente</option></select></div>
        <div className="field third"><label className="lbl">Plazo máximo (años)</label><input className="inp" type="number" min={1} max={30} value={t.plazo} onChange={(e) => set({ plazo: e.target.value })} /></div>
        <div className="field third"><label className="lbl">Enganche mínimo (%)</label><input className="inp" type="number" min={0} max={99} value={t.enganche} onChange={(e) => set({ enganche: e.target.value })} /></div>
        <div className="field third"><label className="lbl">Verificada el</label>
          <div style={{ display: 'flex', gap: 6 }}><input className="inp" type="date" value={t.verificado} onChange={(e) => set({ verificado: e.target.value })} />
            <button type="button" className="btn ghost sm" style={{ marginTop: 4 }} onClick={() => set({ verificado: hoy() })}>Hoy</button></div></div>
        <div className="field"><label className="lbl">Aplica a</label>
          <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap' }}>
            {(['vivienda', 'terreno', 'comercial'] as const).map((c) => <label key={c}><input type="checkbox" checked={t.aplicaA.includes(c)} onChange={() => alternarCat(c)} /> {c}</label>)}
            <label><input type="checkbox" checked={t.seguros} onChange={(e) => set({ seguros: e.target.checked })} /> La tasa incluye seguros</label>
          </div></div>
        <div className="field"><label className="lbl">Nota (la ve el cliente)</label><input className="inp" value={t.nota} onChange={(e) => set({ nota: e.target.value })} /></div>
        <div className="field"><label className="lbl">Fuente de la tasa (link)</label><input className="inp" value={t.fuente} onChange={(e) => set({ fuente: e.target.value })} placeholder="https://…" /></div>
      </div>
    </div>
  );
}

export function TablaFinanciamiento({ opciones }: { opciones: OpcionAdmin[] }) {
  const [toast, aviso] = useToast();
  return <>{opciones.map((o) => <Fila key={o.id} o={o} aviso={aviso} />)}{toast}</>;
}
