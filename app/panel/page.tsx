import { Grafica } from '@/components/panel/Grafica';
import { VerDatos } from '@/components/panel/VerDatos';
import { enlaceWhatsApp } from '@/lib/formato';
import { requerirEquipo } from '@/lib/panel/auth';
import { datosPanel } from '@/lib/panel/cache';
import { calcularResumen } from '@/lib/panel/resumen';
import { hace, primerNombre } from '@/lib/panel/texto';

export default async function PanelResumen() {
  await requerirEquipo();
  const d = await datosPanel();
  const r = calcularResumen(d);
  const serieSemanas = [
    { label: 'Entradas', data: r.semanas.entradas, color: '#257de0' },
    { label: 'Salidas', data: r.semanas.salidas, color: '#f47230' },
  ];
  const serieZonas = [
    { label: 'Propiedades activas', data: r.zonas.map((z) => z.propiedades), color: '#257de0' },
    { label: 'Compradores que buscan ahí', data: r.zonas.map((z) => z.compradores), color: '#f47230' },
  ];

  return (
    <>
      <div className="kpis">
        {r.kpis.map((k) => (
          <div className="kpi" key={k.titulo}>
            <div className="eyebrow">{k.titulo}</div><div className="v">{k.valor}</div><div className="s">{k.detalle}</div>
          </div>
        ))}
      </div>

      <div className="two">
        <div className="box">
          <h3>Quién entra y quién sale</h3>
          <div className="sub">Registros nuevos contra cierres y bajas, por semana (últimas 12). Incluye propiedades y compradores.</div>
          <div className="legend"><span><i style={{ background: 'var(--series-1)' }} />Entradas</span><span><i style={{ background: 'var(--series-2)' }} />Salidas</span></div>
          <Grafica etiquetas={r.semanas.etiquetas} series={serieSemanas} />
          <VerDatos encabezados={['Semana', 'Entradas', 'Salidas']} filas={r.semanas.etiquetas.map((e, i) => [e, r.semanas.entradas[i], r.semanas.salidas[i]])} />
        </div>
        <div className="box">
          <h3>Actividad reciente</h3>
          <div className="sub">Lo último que pasó en la plataforma</div>
          {r.actividad.length ? (
            <ul className="feed">
              {r.actividad.map((e, i) => (
                <li key={i}>
                  <span className={`dot ${e.clase}`}>{e.icono}</span>
                  <span>{e.negrita && <b>{e.negrita}</b>}{e.resto}</span>
                  <span className="muted" style={{ fontSize: 12.5, whiteSpace: 'nowrap' }}>{hace(e.t)}</span>
                </li>
              ))}
            </ul>
          ) : <div className="muted">Todavía no hay registros.</div>}
        </div>
      </div>

      <div className="two">
        <div className="box">
          <h3>Oferta y demanda por zona</h3>
          <div className="sub">
            {r.hueco && r.hueco.diferencia > 0
              ? <>Mayor demanda sin oferta: <b>{r.hueco.zona}</b> ({r.hueco.diferencia} compradores más que propiedades). Ahí conviene captar.</>
              : 'Propiedades activas contra compradores que buscan en cada zona'}
          </div>
          <div className="legend"><span><i style={{ background: 'var(--series-1)' }} />Propiedades activas</span><span><i style={{ background: 'var(--series-2)' }} />Compradores que buscan ahí</span></div>
          <Grafica etiquetas={r.zonas.map((z) => z.zona)} series={serieZonas} horizontal alto={Math.max(200, r.zonas.length * 44)} />
          <VerDatos encabezados={['Zona', 'Propiedades', 'Compradores']} filas={r.zonas.map((z) => [z.zona, z.propiedades, z.compradores])} />
        </div>
        <div className="box">
          <h3>Esperando fotos</h3>
          <div className="sub">Propiedades registradas que todavía no se publican</div>
          {r.sinFotos.length ? (
            <ul className="feed">
              {r.sinFotos.slice(0, 8).map((p) => (
                <li key={p.id}>
                  <span className="dot out">!</span>
                  <span><b>{p.propietario}</b><br /><span className="muted" style={{ fontSize: 13 }}>{p.tipo} en {p.zona} · {hace(p.fecha)}</span></span>
                  <a className="btn ghost sm" target="_blank" rel="noopener noreferrer"
                    href={enlaceWhatsApp(`Hola ${primerNombre(p.propietario)}, para publicar su propiedad solo falta subir las fotos aquí: ${d.origen}/fotos/${p.id}?t=${p.tokenFotos}`, p.telefono)}>Recordar</a>
                </li>
              ))}
            </ul>
          ) : <div className="muted">Todas las propiedades activas tienen fotos.</div>}
        </div>
      </div>
    </>
  );
}
