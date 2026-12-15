import type { Metadata } from 'next';
import Link from 'next/link';
import { AccesoGoogle } from '@/components/cuenta/AccesoGoogle';
import { GraficoSemanas } from '@/components/cuenta/GraficoSemanas';
import { Encabezado } from '@/components/Encabezado';
import { Pie } from '@/components/Pie';
import { cargarCuenta } from '@/lib/cuenta/datos';
import { salirCuenta } from '@/lib/cuenta/acciones';
import { googleDisponible } from '@/lib/cuenta/google';
import { asegurarPerfil } from '@/lib/cuenta/perfil';
import { usuarioActual } from '@/lib/cuenta/sesion';
import type { Conteos } from '@/lib/cuenta/eventos-puro';
import { enlaceWhatsApp } from '@/lib/formato';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Mi cuenta', robots: { index: false, follow: false } };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const METRICAS: { llave: keyof Conteos; texto: string }[] = [
  { llave: 'vista', texto: 'Vistas de la ficha' },
  { llave: 'whatsapp', texto: 'Clics a WhatsApp' },
  { llave: 'agendar', texto: 'Solicitudes de visita' },
  { llave: 'precalificacion', texto: 'Precalificaciones' },
  { llave: 'cotizacion', texto: 'Cotizaciones' },
];

const claseEstado = (e: string) => (e === 'Publicada' ? '' : e === 'Pendiente de fotos' ? ' pend' : e === 'Exclusiva en proceso' ? ' excl' : ' otro');

export default async function MiCuenta({ searchParams }: Props) {
  const sp = await searchParams;
  const yo = await usuarioActual();

  if (!yo) {
    return (
      <>
        <Encabezado />
        <AccesoGoogle
          disponible={await googleDisponible()}
          siguiente="/mi-cuenta"
          eyebrow="Mi cuenta"
          titulo="Siga su propiedad en INMOBO"
          texto="Entre con su cuenta de Google para ver cuántas personas miran su propiedad, piden una visita o se interesan por ella."
          boton="Entrar con Google"
          errorLogin={sp.login === 'error'}
        />
        <Pie />
      </>
    );
  }

  await asegurarPerfil(yo).catch(() => undefined);
  const datos = await cargarCuenta(yo.id).catch(() => null);

  return (
    <>
      <Encabezado />
      <div className="cuenta">
        <div className="cuenta-top">
          <div>
            <div className="eyebrow">Mi cuenta</div>
            <h1>Hola, {yo.nombre.split(' ')[0] || 'bienvenido'}.</h1>
            <div className="muted">{yo.correo}</div>
          </div>
          <form action={salirCuenta}><button className="btn ghost sm">Salir</button></form>
        </div>

        {!datos && <div className="empty"><h3>No pudimos cargar sus propiedades</h3>Intente de nuevo en unos minutos.</div>}
        {datos && !datos.eventosDisponibles && (
          <div className="okbox" style={{ marginBottom: 18 }}>Las estadísticas se activarán en cuanto el equipo termine de configurar el sistema.</div>
        )}

        {datos && datos.propiedades.length === 0 && (
          <div className="empty">
            <h3>Todavía no tiene propiedades en su cuenta</h3>
            <p>Si ya registró una con este correo, aparecerá aquí sola. Si no, puede registrarla ahora.</p>
            <Link className="btn" href="/vender">Registrar mi propiedad</Link>
          </div>
        )}

        {datos?.propiedades.map((p) => {
          const r = p.resumen;
          return (
            <section className="prop-cuenta" key={p.id} aria-label={`Propiedad ${p.id}`}>
              <div className="cab">
                <div className="foto">
                  {p.foto
                    // eslint-disable-next-line @next/next/no-img-element
                    ? <img src={p.foto} alt={`${p.tipo} en ${p.zona}`} />
                    : <div className="sinfoto">Aún sin fotos</div>}
                </div>
                <div className="datos">
                  <div className="eyebrow">Código {p.id}</div>
                  <h2>{p.tipo}{p.zona ? ` en ${p.zona}` : ''}</h2>
                  <span className={'estado-dueno' + claseEstado(p.estado)}>{p.estado}</span>
                  {p.publica
                    ? <Link href={`/propiedad/${p.id}`}>Ver mi ficha en el catálogo</Link>
                    : <span className="muted" style={{ fontSize: 13.5 }}>{p.estado === 'Exclusiva en proceso' ? 'Es exclusiva: no aparece en el catálogo público.' : 'Todavía no aparece en el catálogo.'}</span>}
                  <div className="acciones-dueno">
                    <Link className="btn" href={`/fotos/${p.id}?t=${p.tokenFotos}`}>Subir o cambiar fotos</Link>
                    <a className="btn ghost" target="_blank" rel="noopener noreferrer" href={enlaceWhatsApp(`Hola, soy el propietario de la propiedad ${p.id} (${p.tipo}${p.zona ? ` en ${p.zona}` : ''}) y quiero hablar con INMOBO.`)}>Hablar con INMOBO</a>
                  </div>
                </div>
              </div>

              <div className="cuenta-sub">Últimos 30 días</div>
              <div className="cuenta-nums">
                {METRICAS.map((m) => (
                  <div className="num-g" key={m.llave}>
                    <b>{r.ultimos30[m.llave]}</b>
                    <span>{m.texto}</span>
                    <small>{r.total[m.llave]} en total</small>
                  </div>
                ))}
              </div>
              <div className="vistas-sem">
                <h3>Vistas de la ficha por semana</h3>
                <GraficoSemanas valores={r.vistasPorSemana} />
              </div>
            </section>
          );
        })}

        <section className="estudio-cuenta" aria-label="Estudio de mercado">
          <h3>Estudio de mercado</h3>
          {!datos?.propiedades.length && <p style={{ margin: 0 }}>Su estudio de mercado estará aquí.</p>}
          {datos?.propiedades.map((p) => (
            <div className="estudio-fila" key={p.id}>
              <span><b>{p.tipo}{p.zona ? ` en ${p.zona}` : ''}</b> <span className="muted">· {p.id}</span></span>
              {p.estudio === 'listo'
                ? <span className="estudio-listo">Listo <a className="btn sm" href={`/mi-cuenta/estudio/${p.id}`}>Descargar PDF</a></span>
                : p.estudio === 'revision'
                  ? <span>Ekaterina está revisando su estudio</span>
                  : p.estudio === 'preparando'
                    ? <span>Preparando su estudio…</span>
                    : <span className="muted">Aún no tiene estudio</span>}
            </div>
          ))}
        </section>
        <p className="muted" style={{ fontSize: 13, marginTop: 18 }}>
          Por su privacidad y la de los compradores, aquí solo ve cantidades. Los datos de quienes se interesan los maneja el equipo de INMOBO.
        </p>
      </div>
      <Pie />
    </>
  );
}
