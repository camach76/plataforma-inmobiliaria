'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect } from 'react';
import { useMoneda } from '@/components/Moneda';
import { convertir, type Moneda } from '@/lib/moneda';

type Props = { tipos: string[]; zonas: string[] };

export function Filtros({ tipos, zonas }: Props) {
  const router = useRouter();
  const sp = useSearchParams();
  const { vista, tc } = useMoneda();

  function cambiar(clave: string, valor: string) {
    const nuevo = new URLSearchParams(sp.toString());
    if (valor) nuevo.set(clave, valor);
    else nuevo.delete(clave);
    if (clave === 'max') { if (valor) nuevo.set('mon', vista); else nuevo.delete('mon'); }
    const q = nuevo.toString();
    router.replace(q ? `/?${q}` : '/', { scroll: false });
  }
  const v = (k: string) => sp.get(k) ?? '';
  const monMax: Moneda = sp.get('mon') === 'US$' ? 'US$' : 'Q';

  // Si el visitante cambia de moneda, el tope de precio se pasa a la nueva moneda.
  useEffect(() => {
    const max = Number(sp.get('max'));
    if (!max || monMax === vista) return;
    const paso = vista === 'US$' ? 1000 : 10000;
    const nuevo = new URLSearchParams(sp.toString());
    nuevo.set('max', String(Math.round(convertir(max, monMax, vista, tc.valor) / paso) * paso));
    nuevo.set('mon', vista);
    router.replace(`/?${nuevo.toString()}`, { scroll: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vista]);
  const hayFiltros = ['op', 'tipo', 'zona', 'dorm', 'max'].some((k) => v(k));

  return (
    <div className="filters">
      <label>Operación
        <select value={v('op')} onChange={(e) => cambiar('op', e.target.value)}>
          <option value="">Comprar o rentar</option>
          <option value="Vender">Comprar</option>
          <option value="Rentar">Rentar</option>
        </select>
      </label>
      <label>Tipo
        <select value={v('tipo')} onChange={(e) => cambiar('tipo', e.target.value)}>
          <option value="">Todos</option>
          {tipos.map((t) => <option key={t}>{t}</option>)}
        </select>
      </label>
      <label>Zona
        <input list="lista-zonas" placeholder="Todas" defaultValue={v('zona')} key={v('zona')}
          onBlur={(e) => { if (e.target.value !== v('zona')) cambiar('zona', e.target.value.trim()); }}
          onKeyDown={(e) => { if (e.key === 'Enter') cambiar('zona', e.currentTarget.value.trim()); }} />
        <datalist id="lista-zonas">{zonas.map((z) => <option key={z} value={z} />)}</datalist>
      </label>
      <label>Dormitorios
        <select value={v('dorm')} onChange={(e) => cambiar('dorm', e.target.value)}>
          <option value="">Cualquiera</option>
          {[1, 2, 3, 4, 5].map((k) => <option key={k} value={k}>{k} o más</option>)}
        </select>
      </label>
      <label>Precio máximo ({vista})
        <input type="number" min={0} step={vista === 'US$' ? 10000 : 50000} placeholder="Sin límite" defaultValue={v('max')}
          key={v('max')} onBlur={(e) => cambiar('max', e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') cambiar('max', e.currentTarget.value); }} />
      </label>
      {hayFiltros && <button type="button" className="limpiar" onClick={() => router.replace('/', { scroll: false })}>Limpiar</button>}
    </div>
  );
}
