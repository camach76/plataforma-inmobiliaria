import type { Metadata } from 'next';
import { AccesoGoogle } from '@/components/cuenta/AccesoGoogle';
import { BotonMeInteresa } from '@/components/cuenta/BotonMeInteresa';
import { Encabezado } from '@/components/Encabezado';
import { Pie } from '@/components/Pie';
import { googleDisponible } from '@/lib/cuenta/google';
import { leerPerfil } from '@/lib/cuenta/perfil';
import { usuarioActual } from '@/lib/cuenta/sesion';
import { listarExclusivas } from '@/lib/exclusivas';
import { esTelefonoGT } from '@/lib/campos';
import { supabaseServidor } from '@/lib/supabase/servidor';

export const dynamic = 'force-dynamic';
// Sin sesión no se muestra nada de las propiedades; con sesión, solo datos seguros. No se indexa.
export const metadata: Metadata = { title: 'Propiedades exclusivas', robots: { index: false, follow: false } };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const Candado = ({ tam = 14 }: { tam?: number }) => (
  <svg viewBox="0 0 24 24" width={tam} height={tam} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 018 0v3" />
  </svg>
);

export default async function Exclusivas({ searchParams }: Props) {
  const sp = await searchParams;
  const yo = await usuarioActual();

  if (!yo) {
    return (
      <>
        <Encabezado />
        <AccesoGoogle
          disponible={await googleDisponible()}
          siguiente="/exclusivas"
          eyebrow="Exclusivas INMOBO"
          titulo="Propiedades que no están en ningún portal, solo para clientes INMOBO"
          texto="Son propiedades que sus dueños nos confiaron en exclusiva. No las encontrará en otras páginas: las ofrecemos solo a clientes registrados."
          boton="Entrar con Google para verlas"
          errorLogin={sp.login === 'error'}
        />
        <Pie />
      </>
    );
  }

  const [tarjetas, perfil, previas] = await Promise.all([
    listarExclusivas().catch(() => null),
    leerPerfil(yo.id).catch(() => null),
    supabaseServidor().from('solicitudes_exclusivas').select('propiedad_id').eq('usuario_id', yo.id).in('estado', ['nueva', 'contactado'])
      .then((r) => new Set((r.data ?? []).map((x) => x.propiedad_id as string)), () => new Set<string>()),
  ]);
  const tieneTelefono = esTelefonoGT(perfil?.telefono ?? '');

  return (
    <>
      <Encabezado />
      <div className="wrap">
        <div className="excl-intro">
          <div className="eyebrow" style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}><Candado /> Exclusivas INMOBO</div>
          <h1>Propiedades que no están en ningún portal</h1>
          <p className="muted">Solo para clientes INMOBO. Por privacidad de sus dueños mostramos un rango de precio; los detalles y la ubicación se los damos al hablar con nosotros.</p>
        </div>
        {tarjetas === null && <div className="empty"><h3>No pudimos cargar las exclusivas</h3>Intente de nuevo en unos minutos.</div>}
        {tarjetas && tarjetas.length === 0 && (
          <div className="empty"><h3>Por ahora no hay exclusivas disponibles</h3>Estamos sumando propiedades nuevas. Vuelva pronto.</div>
        )}
        <div className="excl-grid">
          {tarjetas?.map((t) => (
            <article className="excl-card" key={t.id}>
              <div className="img">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {t.foto && <img src={t.foto} alt={`${t.tipo} en ${t.zona}`} loading="lazy" />}
                <span className="lock"><Candado tam={13} /> Exclusiva</span>
              </div>
              <div className="cuerpo">
                <div className="eyebrow">{t.zona}</div>
                <h3>{t.tipo}</h3>
                <div className="datos-mini">
                  {t.dormitorios != null && <span>{t.dormitorios} dorm.</span>}
                  {t.m2 != null && <span>{Math.round(t.m2).toLocaleString('en-US')} m²</span>}
                </div>
                {t.rango && <div className="precio">{t.rango}</div>}
                {t.rangoRenta && <div className="precio" style={{ fontSize: 16 }}>Renta: {t.rangoRenta}</div>}
                <div className="pie-card">
                  <BotonMeInteresa propiedadId={t.id} tieneTelefono={tieneTelefono} yaSolicitada={previas.has(t.id)} />
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
      <Pie />
    </>
  );
}
