'use client';
import { useMoneda } from '@/components/Moneda';
import type { Kpi as KpiDatos } from '@/lib/panel/resumen';
import { convertir, cortoEn, otraMoneda } from '@/lib/moneda';

/** Un indicador del resumen; si es un monto, se ve en la moneda elegida en el encabezado. */
export function Kpi({ k }: { k: KpiDatos }) {
  const { vista, tc } = useMoneda();
  const esMonto = k.montoQ != null;
  const valor = esMonto ? cortoEn(vista, convertir(k.montoQ!, 'Q', vista, tc.valor)) : k.valor;
  const extra = esMonto && k.conEquivalente ? ` · ≈ ${cortoEn(otraMoneda(vista), convertir(k.montoQ!, 'Q', otraMoneda(vista), tc.valor))}` : '';
  return (
    <div className="kpi">
      <div className="eyebrow">{k.titulo}</div><div className="v">{valor}</div><div className="s">{k.detalle}{extra}</div>
    </div>
  );
}
