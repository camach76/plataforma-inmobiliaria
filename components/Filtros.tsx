'use client';
import { useRouter, useSearchParams } from 'next/navigation';

type Props = { tipos: string[]; zonas: string[] };

export function Filtros({ tipos, zonas }: Props) {
  const router = useRouter();
  const sp = useSearchParams();

  function cambiar(clave: string, valor: string) {
    const nuevo = new URLSearchParams(sp.toString());
    if (valor) nuevo.set(clave, valor);
    else nuevo.delete(clave);
    const q = nuevo.toString();
    router.replace(q ? `/?${q}` : '/', { scroll: false });
  }
  const v = (k: string) => sp.get(k) ?? '';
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
        <select value={v('zona')} onChange={(e) => cambiar('zona', e.target.value)}>
          <option value="">Todas</option>
          {zonas.map((z) => <option key={z}>{z}</option>)}
        </select>
      </label>
      <label>Dormitorios
        <select value={v('dorm')} onChange={(e) => cambiar('dorm', e.target.value)}>
          <option value="">Cualquiera</option>
          {[1, 2, 3, 4, 5].map((k) => <option key={k} value={k}>{k} o más</option>)}
        </select>
      </label>
      <label>Precio máximo (Q)
        <input type="number" min={0} step={50000} placeholder="Sin límite" defaultValue={v('max')}
          key={v('max')} onBlur={(e) => cambiar('max', e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') cambiar('max', e.currentTarget.value); }} />
      </label>
      {hayFiltros && <button type="button" className="limpiar" onClick={() => router.replace('/', { scroll: false })}>Limpiar</button>}
    </div>
  );
}
