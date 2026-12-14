'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { useMoneda } from '@/components/Moneda';
import { conComas, numeroDeTexto } from '@/lib/campos';
import { ENGANCHE_BUSQUEDA, ENGANCHE_MAX_PCT, ENGANCHE_MIN_PCT, PLAZO_BUSQUEDA, PLAZO_MAX } from '@/lib/cuota-maxima';

export type BancoBusqueda = { id: number; entidad: string; producto: string; tasaQ: number | null; tasaUsd: number | null };

/** "¿Cuánto quiere pagar al mes?": calcula el precio máximo que alcanza y filtra el catálogo. */
export function BuscadorCuota({ bancos }: { bancos: BancoBusqueda[] }) {
  const router = useRouter();
  const sp = useSearchParams();
  const { vista } = useMoneda();
  const activa = Number(sp.get('cuota')) > 0;
  const [monto, setMonto] = useState(activa ? conComas(sp.get('cuota') ?? '') : '');
  const [moneda, setMoneda] = useState<'Q' | 'US$'>(sp.get('cmon') === 'US$' ? 'US$' : (activa ? 'Q' : vista));
  const [eng, setEng] = useState(sp.get('eng') ?? String(ENGANCHE_BUSQUEDA));
  const [plazo, setPlazo] = useState(sp.get('plazo') ?? String(PLAZO_BUSQUEDA));
  const [banco, setBanco] = useState(sp.get('banco') ?? 'prom');
  const [error, setError] = useState('');

  function buscar(e: React.FormEvent) {
    e.preventDefault();
    const cuota = numeroDeTexto(monto);
    if (!cuota || cuota <= 0) { setError('Escriba cuánto quiere pagar al mes.'); return; }
    setError('');
    const q = new URLSearchParams();
    q.set('op', 'Vender');
    q.set('cuota', String(cuota));
    q.set('cmon', moneda);
    const ne = Number(eng), np = Number(plazo);
    if (Number.isFinite(ne) && ne > 0) q.set('eng', String(Math.min(Math.max(ne, ENGANCHE_MIN_PCT), ENGANCHE_MAX_PCT)));
    if (Number.isFinite(np) && np > 0) q.set('plazo', String(Math.min(Math.max(Math.round(np), 1), PLAZO_MAX)));
    if (banco !== 'prom') q.set('banco', banco);
    router.push(`/?${q.toString()}#propiedades`);
  }

  return (
    <form className="cuota-busca" onSubmit={buscar} aria-label="Buscar por cuota mensual">
      <h3>¿Cuánto quiere pagar al mes?</h3>
      <div className="muted" style={{ fontSize: 14 }}>Le mostramos las propiedades en venta que alcanza con esa cuota.</div>
      <div className="fila">
        <div className="money">
          <div className="money-pick" role="group" aria-label="Moneda de la cuota">
            {(['Q', 'US$'] as const).map((m) => <button type="button" key={m} className={moneda === m ? 'on' : ''} aria-pressed={moneda === m} onClick={() => setMoneda(m)}>{m}</button>)}
          </div>
          <input className="inp" inputMode="decimal" autoComplete="off" maxLength={14} placeholder="Cuota mensual" aria-label="Cuota mensual" value={monto} onChange={(e) => setMonto(conComas(e.target.value))} />
        </div>
        <button type="submit" className="btn">Buscar por cuota</button>
      </div>
      <div className="err" role="alert" style={{ minHeight: 0 }}>{error}</div>
      <details>
        <summary>Opciones avanzadas</summary>
        <div className="avanz">
          <label className="lbl">Enganche (%)
            <input className="inp" inputMode="numeric" value={eng} onChange={(e) => setEng(e.target.value.replace(/[^0-9]/g, '').slice(0, 2))}
              onBlur={() => setEng(String(Math.min(Math.max(Number(eng) || ENGANCHE_BUSQUEDA, ENGANCHE_MIN_PCT), ENGANCHE_MAX_PCT)))} />
            <span className="hint">De {ENGANCHE_MIN_PCT} a {ENGANCHE_MAX_PCT}</span>
          </label>
          <label className="lbl">Plazo (años)
            <input className="inp" inputMode="numeric" value={plazo} onChange={(e) => setPlazo(e.target.value.replace(/[^0-9]/g, '').slice(0, 2))}
              onBlur={() => setPlazo(String(Math.min(Math.max(Number(plazo) || PLAZO_BUSQUEDA, 1), PLAZO_MAX)))} />
            <span className="hint">De 1 a {PLAZO_MAX}</span>
          </label>
          <label className="lbl">Banco
            <select className="inp" value={banco} onChange={(e) => setBanco(e.target.value)}>
              <option value="prom">Tasa promedio de los bancos</option>
              {bancos.map((b) => {
                const t = moneda === 'Q' ? b.tasaQ : b.tasaUsd;
                return t == null ? null : <option key={b.id} value={b.id}>{b.entidad} · {b.producto} · {t.toFixed(2)} %</option>;
              })}
            </select>
          </label>
        </div>
      </details>
    </form>
  );
}
