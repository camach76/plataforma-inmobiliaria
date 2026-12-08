'use client';
import { enlaceWhatsApp } from '@/lib/formato';
import { aMoneda } from '@/lib/moneda';
import { Monto } from '../Moneda';
import { cambiarEstadoExterna } from '@/lib/radar/acciones';
import { ESTADOS_EXTERNA } from '@/lib/radar/config';
import { type PanelExterna, type PanelSintoniaExt, mensajeContactoExterna } from '@/lib/radar/tipos';
import { Anillo } from '../Anillo';
import { SelectorEstado } from './SelectorEstado';

type Props = { e: PanelExterna; s: PanelSintoniaExt; nombreComprador: string; aviso: (t: string) => void };

/** Un anuncio de otra página con su Sintonía: "Encuentra24 tiene esta propiedad · 88% de Sintonía con Lucía Herrera". */
export function ItemRadar({ e, s, nombreComprador, aviso }: Props) {
  return (
    <div className="pair" style={{ gridTemplateColumns: '56px 1fr auto' }}>
      <Anillo score={s.score} size={52} />
      <div>
        <div className="t">
          {e.fuente} tiene esta propiedad · {s.score}% de {s.tipo === 'Casi' ? 'Casi sintonía' : 'Sintonía'} con {nombreComprador}
        </div>
        <div style={{ fontSize: 14, marginTop: 2 }}>{e.titulo}{e.zona && ` · ${e.zona}`}{e.precio != null && <> · <Monto moneda={aMoneda(e.moneda)} valor={e.precio} etiqueta="Anuncio" pequeno /></>}</div>
        {e.resumen && <div className="x">{e.resumen}</div>}
        <div className="x">{s.explicacion}</div>
        {e.contacto && <div className="x">Contacto publicado: {e.contacto}</div>}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'stretch' }}>
        {e.urlReal && <a className="btn ghost sm" target="_blank" rel="noopener noreferrer nofollow" href={e.url}>Ver anuncio</a>}
        {e.telefono && <a className="btn ghost sm" target="_blank" rel="noopener noreferrer" href={enlaceWhatsApp(mensajeContactoExterna(e), e.telefono)}>WhatsApp al contacto</a>}
        <SelectorEstado actual={e.estado} opciones={ESTADOS_EXTERNA} aviso={aviso} guardar={(est) => cambiarEstadoExterna(e.id, est)} />
      </div>
    </div>
  );
}
