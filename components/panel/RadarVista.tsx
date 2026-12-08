'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { hace } from '@/lib/panel/texto';
import { type PanelComprador, compradorActivo } from '@/lib/panel/tipos';
import type { DatosRadar } from '@/lib/radar/tipos';
import { AgregarAnuncio } from './AgregarAnuncio';
import { BotonBuscar } from './BotonBuscar';
import { ItemRadar } from './ItemRadar';
import { useToast } from './Toast';

const FILTROS = ['Activas', 'Descartadas', 'Todas'] as const;
const DESCARTADO = ['Descartada', 'Ya no disponible'];

export function RadarVista({ datos, compradores }: { datos: DatosRadar; compradores: PanelComprador[] }) {
  const [filtro, setFiltro] = useState<(typeof FILTROS)[number]>('Activas');
  const [toast, aviso] = useToast();
  const router = useRouter();
  const { externas, sintonias, corridas, uso } = datos;
  const ext = new Map(externas.map((e) => [e.id, e]));

  // Mientras haya una búsqueda en curso (menos de 15 min), se actualiza sola cada 8 segundos
  const enCurso = corridas.some((c) => c.estado === 'en curso' && Date.now() - new Date(c.creado).getTime() < 15 * 60_000);
  useEffect(() => {
    if (!enCurso) return;
    const t = setInterval(() => router.refresh(), 8000);
    return () => clearInterval(t);
  }, [enCurso, router]);

  const grupos = compradores.filter(compradorActivo).map((c) => {
    const items = sintonias.filter((s) => s.compradorId === c.id).map((s) => ({ s, e: ext.get(s.externaId)! })).filter((x) => x.e)
      .filter((x) => filtro === 'Todas' || (filtro === 'Descartadas') === DESCARTADO.includes(x.e.estado));
    const ultima = corridas.find((r) => r.compradorId === c.id);
    return { c, items, ultima, mejor: items[0]?.s.score ?? 0 };
  }).sort((a, b) => b.mejor - a.mejor);

  const nuevas = externas.filter((e) => e.estado === 'Nueva').length;

  return (
    <>
      <div className="toolbar" style={{ justifyContent: 'space-between' }}>
        <div className="seg">{FILTROS.map((f) => <button key={f} className={f === filtro ? 'on' : ''} onClick={() => setFiltro(f)}>{f}</button>)}</div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <span className="muted" style={{ fontSize: 13 }}>{nuevas} nuevas</span>
          <Link className="btn ghost" href="/panel/radar/fuentes">Fuentes</Link>
          <AgregarAnuncio aviso={aviso} />
        </div>
      </div>

      <div className="box" style={{ marginBottom: 18 }}>
        <h3>Consumo del Radar · {uso.mesNombre}</h3>
        <div className="sub">
          <b>{uso.busquedasMes}</b> búsquedas web este mes en {uso.corridasMes} corridas · ≈ <b>US$ {uso.costoEstimadoUsd.toFixed(2)}</b> solo en búsquedas (US$10 por cada 1,000); los tokens de Claude se cobran aparte, por lo general unos centavos por corrida.
          {' '}Hoy se buscó para {uso.compradoresHoy} de {uso.limiteCompradoresPorDia} compradores permitidos, con un máximo de {uso.limiteBusquedasPorComprador} búsquedas por comprador. Cada comprador se busca una vez al día.
        </div>
      </div>

      {enCurso && <div className="okbox" style={{ marginTop: 0, marginBottom: 18, background: 'var(--warn-soft)' }}>Hay una búsqueda en curso. Esta página se actualiza sola.</div>}

      {grupos.length === 0 && <div className="empty"><h3>Sin compradores activos</h3>Cuando haya compradores, el Radar buscará propiedades para ellos.</div>}
      {grupos.map(({ c, items, ultima }) => (
        <div key={c.id} className="box" style={{ marginBottom: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center', flexWrap: 'wrap', marginBottom: 10 }}>
            <div>
              <h3 style={{ fontSize: 17 }}>{c.nombre}</h3>
              <div className="muted" style={{ fontSize: 13 }}>{c.busca}</div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span className="muted" style={{ fontSize: 12.5 }}>
                {!ultima ? 'Todavía no se ha buscado'
                  : ultima.estado === 'en curso' ? 'Buscando…'
                  : ultima.estado === 'error' ? `Falló ${hace(ultima.creado)}`
                  : `Última búsqueda ${hace(ultima.creado)}: ${ultima.encontrados} anuncios, ${ultima.enSintonia} en sintonía`}
              </span>
              <BotonBuscar compradorId={c.id} aviso={aviso} />
            </div>
          </div>
          {ultima?.estado === 'error' && ultima.error && <div className="err" style={{ minHeight: 0, marginBottom: 8 }}>{ultima.error}</div>}
          {items.length ? (
            <div className="pairs">{items.map(({ s, e }) => <ItemRadar key={e.id} e={e} s={s} nombreComprador={c.nombre} aviso={aviso} />)}</div>
          ) : <div className="muted" style={{ fontSize: 13.5 }}>Sin propiedades del mercado con sintonía{filtro !== 'Todas' ? ` en «${filtro.toLowerCase()}»` : ''}.</div>}
        </div>
      ))}
      {toast}
    </>
  );
}
