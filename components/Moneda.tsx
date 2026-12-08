'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { type Moneda, type TipoCambio, aMoneda, notaTipoCambio, verMonto } from '@/lib/moneda';

/** `cambios` sube solo cuando el visitante elige moneda (no cuando se lee lo guardado al abrir la página). */
type Valor = { vista: Moneda; cambios: number; elegir: (m: Moneda) => void; tc: TipoCambio };
const Contexto = createContext<Valor>({ vista: 'Q', cambios: 0, elegir: () => {}, tc: { valor: 7.7, fecha: '', origen: 'configuracion' } });

const LLAVE = 'moneda-vista';

/** Guarda en el navegador la moneda en que el visitante quiere ver los montos. */
export function ProveedorMoneda({ tc, children }: { tc: TipoCambio; children: React.ReactNode }) {
  const [vista, setVista] = useState<Moneda>('Q');
  const [cambios, setCambios] = useState(0);
  useEffect(() => {
    try {
      const g = localStorage.getItem(LLAVE);
      if (g === 'Q' || g === 'US$') setVista(g);
    } catch { /* el navegador no deja guardar: se usa quetzales */ }
  }, []);
  const elegir = useCallback((m: Moneda) => {
    setVista(m);
    setCambios((n) => n + 1);
    try { localStorage.setItem(LLAVE, m); } catch { /* no pasa nada */ }
  }, []);
  const valor = useMemo(() => ({ vista, cambios, elegir, tc }), [vista, cambios, elegir, tc]);
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export const useMoneda = () => useContext(Contexto);

/** Selector Q / US$ del encabezado. */
export function SelectorMoneda() {
  const { vista, elegir } = useMoneda();
  return (
    <div className="seg moneda-sel" role="group" aria-label="Moneda en que se ven los montos">
      <button type="button" className={vista === 'Q' ? 'on' : ''} aria-pressed={vista === 'Q'} onClick={() => elegir('Q')}>Q</button>
      <button type="button" className={vista === 'US$' ? 'on' : ''} aria-pressed={vista === 'US$'} onClick={() => elegir('US$')}>US$</button>
    </div>
  );
}

/**
 * Un monto en la moneda que el visitante eligió. Si la propiedad está en la otra moneda,
 * se ve convertido con "≈" y debajo el precio original.
 */
export function Monto({ moneda, valor, dec = 0, sufijo = '', etiqueta = 'Precio', pequeno = false, enLinea = false }: {
  moneda: Moneda; valor: number | null; dec?: number; sufijo?: string; etiqueta?: string; pequeno?: boolean; enLinea?: boolean;
}) {
  const { vista, tc } = useMoneda();
  const m = verMonto(moneda, valor, vista, tc.valor, dec);
  return (
    <>
      {m.principal}{valor != null && sufijo}
      {m.original && enLinea && <span className="muted"> ({m.original}{sufijo})</span>}
      {m.original && !enLinea && <small className="monto-orig" style={pequeno ? { fontSize: 11.5 } : undefined}>{etiqueta}: {m.original}{sufijo}</small>}
    </>
  );
}

/** Letra pequeña con el tipo de cambio, solo cuando alguno de los montos mostrados se está convirtiendo. */
export function NotaCambio({ monedas, siempre = false }: { monedas?: Moneda[]; siempre?: boolean }) {
  const { vista, tc } = useMoneda();
  if (!siempre && !(monedas ?? []).some((m) => m !== vista)) return null;
  return <div className="nota-tc">{notaTipoCambio(tc)}</div>;
}

/** Precio (o renta mensual) de una propiedad, en la moneda que el visitante eligió. */
export function PrecioPropiedad({ moneda, precio, operacion, pequeno }: { moneda: string; precio: number | null; operacion: string; pequeno?: boolean }) {
  const renta = operacion === 'Rentar';
  return <Monto moneda={aMoneda(moneda)} valor={precio} sufijo={renta ? ' / mes' : ''} etiqueta={renta ? 'Renta' : 'Precio'} pequeno={pequeno} />;
}
