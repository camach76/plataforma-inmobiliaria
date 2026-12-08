'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useMoneda } from '@/components/Moneda';
import { numero } from '@/lib/formato';

const TOPES = { Q: [500000, 1000000, 2000000, 3500000, 5000000, 8000000], 'US$': [100000, 200000, 350000, 500000, 750000, 1000000] } as const;
const PESTANAS = ['Comprar', 'Rentar', 'Invertir'] as const;

/** Buscador de la portada: manda a los mismos filtros del catálogo (operación, zona, tipo y precio máximo). */
export function Buscador({ tipos }: { tipos: string[] }) {
  const router = useRouter();
  const { vista } = useMoneda();
  const [pestana, setPestana] = useState<(typeof PESTANAS)[number]>('Comprar');
  const [zona, setZona] = useState('');
  const [tipo, setTipo] = useState('');
  const [max, setMax] = useState('');

  function buscar(e: React.FormEvent) {
    e.preventDefault();
    const q = new URLSearchParams();
    q.set('op', pestana === 'Rentar' ? 'Rentar' : 'Vender'); // Invertir busca propiedades en venta
    if (zona.trim()) q.set('zona', zona.trim());
    if (tipo) q.set('tipo', tipo);
    if (max) { q.set('max', max); q.set('mon', vista); }
    router.push(`/?${q.toString()}#propiedades`);
  }

  return (
    <form className="buscador" onSubmit={buscar} role="search" aria-label="Buscar propiedades">
      <div className="tabs-b" role="tablist">
        {PESTANAS.map((t) => (
          <button key={t} type="button" role="tab" aria-selected={pestana === t} className={pestana === t ? 'on' : ''} onClick={() => setPestana(t)}>{t}</button>
        ))}
      </div>
      <div className="campos">
        <label>Zona
          <input value={zona} onChange={(e) => setZona(e.target.value)} placeholder="Zona 16, Carretera a El Salvador…" />
        </label>
        <label>Tipo
          <select value={tipo} onChange={(e) => setTipo(e.target.value)}>
            <option value="">Todos los tipos</option>
            {tipos.map((t) => <option key={t}>{t}</option>)}
          </select>
        </label>
        <label>Presupuesto máximo
          <select value={max} onChange={(e) => setMax(e.target.value)}>
            <option value="">Sin límite</option>
            {TOPES[vista].map((n) => <option key={n} value={n}>{vista} {numero(n)}</option>)}
          </select>
        </label>
        <button type="submit" className="ir">Buscar propiedades</button>
      </div>
    </form>
  );
}
