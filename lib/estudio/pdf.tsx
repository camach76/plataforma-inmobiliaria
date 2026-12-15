import 'server-only';
import React from 'react';
import { Circle, Document, G, Link, Page, Path, Rect, StyleSheet, Svg, Text, View, renderToBuffer } from '@react-pdf/renderer';
import { LOGO_HORIZONTAL, LOGO_PRINCIPAL, type LogoTrazos } from '@/lib/estudio/logo';
import { puntosDeMapa } from '@/lib/estudio/zonas';
import type { Comparable, Resultados, Sujeto } from '@/lib/estudio/tipos';

// Marca INMOBO (inmobo/MARCA.md)
const C = { jade: '#0F3D3E', champan: '#C59B6D', marfil: '#F7F5F0', blanco: '#FFFFFF', texto: '#1C2321', esmeralda: '#1B7A6E', piedra: '#EFEBE3', linea: '#E6E1D7', gris: '#4A5A57' };

export const TEXTO_NOTA = 'Estudio de referencia basado en anuncios públicos y propiedades INMOBO. No es un avalúo.';

const st = StyleSheet.create({
  pagina: { backgroundColor: C.marfil, padding: 40, fontFamily: 'Helvetica', fontSize: 10, color: C.texto },
  cab: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 22, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: C.linea },
  cabTexto: { fontSize: 9, color: C.gris },
  h1: { fontFamily: 'Helvetica-Bold', fontSize: 22, color: C.jade, marginBottom: 4 },
  h2: { fontFamily: 'Helvetica-Bold', fontSize: 13, color: C.jade, marginBottom: 8, marginTop: 16 },
  gris: { color: C.gris },
  tarjeta: { backgroundColor: C.blanco, borderRadius: 12, padding: 16, borderWidth: 1, borderColor: C.linea },
  kpis: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 10 },
  kpi: { backgroundColor: C.blanco, borderRadius: 10, padding: 12, borderWidth: 1, borderColor: C.linea, width: '48.5%' },
  kpiEt: { fontSize: 8.5, color: C.gris, textTransform: 'uppercase', letterSpacing: 0.6 },
  kpiV: { fontFamily: 'Helvetica-Bold', fontSize: 15, color: C.jade, marginTop: 3 },
  kpiS: { fontSize: 8.5, color: C.gris, marginTop: 2 },
  aviso: { backgroundColor: '#F3EADD', borderRadius: 10, padding: 10, marginTop: 10, color: '#6E5434', fontFamily: 'Helvetica-Bold' },
  filaTabla: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: C.linea, paddingVertical: 5, alignItems: 'center' },
  filaCab: { backgroundColor: C.jade },
  celda: { fontSize: 8.5, paddingHorizontal: 3 },
  pie: { position: 'absolute', bottom: 22, left: 40, right: 40, flexDirection: 'row', justifyContent: 'space-between', fontSize: 8, color: C.gris },
});

const numero = (n: number, dec = 0) => n.toLocaleString('en-US', { maximumFractionDigits: dec, minimumFractionDigits: dec });
const dinero = (n: number, m: string, dec = 0) => `${m} ${numero(n, dec)}`;
const fechaLarga = (d: Date) => d.toLocaleDateString('es-GT', { timeZone: 'America/Guatemala', day: 'numeric', month: 'long', year: 'numeric' });

/** Horizontal para el encabezado de cada página; principal (vertical) para la portada. */
function Logo({ alto = 28, logo = LOGO_HORIZONTAL }: { alto?: number; logo?: LogoTrazos }) {
  const ancho = (alto * logo.ancho) / logo.alto;
  return (
    <Svg width={ancho} height={alto} viewBox={`0 0 ${logo.ancho} ${logo.alto}`}>
      {logo.elementos.map((t, i) => (
        <G key={i} transform={t.transform}>
          <Path d={t.d} fill={t.fill} stroke={t.stroke} strokeWidth={t.strokeWidth} strokeLinejoin={t.stroke ? 'miter' : undefined} />
        </G>
      ))}
    </Svg>
  );
}

function Cabecera({ fecha, titulo }: { fecha: string; titulo: string }) {
  return (
    <View style={st.cab} fixed>
      <Logo alto={26} />
      <Text style={st.cabTexto}>{titulo} · {fecha}</Text>
    </View>
  );
}

function Pie({ nota }: { nota: string }) {
  return (
    <View style={st.pie} fixed>
      <Text>{nota}</Text>
      <Text render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`} />
    </View>
  );
}

/** Barras: precio por m² de la propiedad contra cada comparable. */
function GraficoBarras({ sujetoM2, comps, moneda, etiqueta }: { sujetoM2: number | null; comps: Comparable[]; moneda: string; etiqueta: string }) {
  const filas = [
    ...(sujetoM2 != null ? [{ nombre: 'Su propiedad', v: sujetoM2, propio: true }] : []),
    ...[...comps].sort((a, b) => a.precioM2 - b.precioM2).slice(0, 12).map((c, i) => ({ nombre: `${c.portal} ${i + 1}`, v: c.precioM2, propio: false })),
  ];
  if (!filas.length) return null;
  const max = Math.max(...filas.map((f) => f.v));
  const ancho = 330;
  return (
    <View style={{ marginTop: 6 }}>
      <Text style={{ fontSize: 9, color: C.gris, marginBottom: 6 }}>{etiqueta} ({moneda})</Text>
      {filas.map((f, i) => (
        <View key={i} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
          <Text style={{ width: 90, fontSize: 8.5, fontFamily: f.propio ? 'Helvetica-Bold' : 'Helvetica' }}>{f.nombre}</Text>
          <Svg width={ancho} height={11}>
            <Rect x={0} y={1} width={Math.max(2, (f.v / max) * ancho)} height={9} rx={2} fill={f.propio ? C.champan : C.jade} />
          </Svg>
          <Text style={{ fontSize: 8.5, marginLeft: 6 }}>{numero(f.v)}</Text>
        </View>
      ))}
    </View>
  );
}

const MAPA_ANCHO = 500;
const MAPA_ALTO = 330;

/** Puntos del mapa; si algo falla o hay menos de 2 zonas conocidas, [] y la página del mapa se omite sin romper el PDF. */
function puntosDelEstudio(sujeto: Sujeto | null, comps: Comparable[]) {
  try {
    return puntosDeMapa([...(sujeto ? [{ zona: sujeto.zona, esSujeto: true }] : []), ...comps.map((c) => ({ zona: c.zona }))], MAPA_ANCHO, MAPA_ALTO);
  } catch { return []; }
}

function Mapa({ puntos }: { puntos: ReturnType<typeof puntosDeMapa> }) {
  const ancho = MAPA_ANCHO;
  const alto = MAPA_ALTO;
  return (
    <View>
      <Svg width={ancho} height={alto} style={{ backgroundColor: C.piedra, borderRadius: 12 }}>
        <Rect x={0} y={0} width={ancho} height={alto} rx={12} fill={C.piedra} />
        {puntos.map((p, i) => (
          <React.Fragment key={i}>
            <Circle cx={p.x} cy={p.y} r={p.esSujeto ? 11 : 6 + Math.min(p.cantidad, 6)} fill={p.esSujeto ? C.champan : C.jade} fillOpacity={0.85} />
            <Text x={Math.min(p.x + 14, ancho - 70)} y={p.y + 3} style={{ fontSize: 8.5 }} fill={C.texto}>{p.zona}</Text>
          </React.Fragment>
        ))}
      </Svg>
      <View style={{ marginTop: 10 }}>
        {puntos.map((p, i) => (
          <View key={i} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 3 }}>
            <Svg width={10} height={10}><Circle cx={5} cy={5} r={4} fill={p.esSujeto ? C.champan : C.jade} /></Svg>
            <Text style={{ fontSize: 9, marginLeft: 6 }}>{p.zona}{p.esSujeto ? ' · su propiedad' : ''} — {p.cantidad} {p.cantidad === 1 ? 'referencia' : 'referencias'}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

export type DatosPdf = {
  sujeto: Sujeto | null;
  titulo: string; // "Apartamento en Zona 14" (sin dirección ni edificio)
  comparables: Comparable[]; // ya sin los excluidos
  resultados: Resultados;
  fecha: Date;
};

const COLS = [
  { k: 'tipo', t: 'Tipo', w: 11 }, { k: 'zona', t: 'Zona', w: 13 }, { k: 'm2', t: 'm²', w: 7 }, { k: 'dorm', t: 'Dorm.', w: 6 },
  { k: 'precio', t: 'Precio', w: 15 }, { k: 'pm2', t: 'Precio/m²', w: 12 }, { k: 'dias', t: 'Días', w: 8 }, { k: 'fuente', t: 'Fuente', w: 28 },
] as const;

export function DocumentoEstudio({ d }: { d: DatosPdf }) {
  const r = d.resultados;
  const m = r.moneda;
  const fecha = fechaLarga(d.fecha);
  const esVenta = r.modo === 'venta';
  const sujetoM2 = d.sujeto?.precio && d.sujeto.m2c ? d.sujeto.precio / d.sujeto.m2c : null;
  const whats = String(process.env.NEXT_PUBLIC_WHATSAPP_EMPRESA ?? '').replace(/\D/g, '');
  const whatsTexto = whats.length >= 11 ? `+${whats.slice(0, 3)} ${whats.slice(3, 7)} ${whats.slice(7)}` : '';
  const puntosMapa = puntosDelEstudio(d.sujeto, d.comparables);

  return (
    <Document title={`Estudio de mercado · ${d.titulo}`} author="INMOBO Bienes Raíces" subject="Estudio de mercado">
      {/* 1) Portada */}
      <Page size="A4" style={{ ...st.pagina, padding: 0 }}>
        <View style={{ padding: 50, flexGrow: 1 }}>
          <Logo alto={110} logo={LOGO_PRINCIPAL} />
          <View style={{ marginTop: 120 }}>
            <Text style={{ fontSize: 11, color: C.champan, letterSpacing: 2, textTransform: 'uppercase', fontFamily: 'Helvetica-Bold' }}>INMOBO · Bienes Raíces Guatemala</Text>
            <Text style={{ fontFamily: 'Helvetica-Bold', fontSize: 42, color: C.jade, marginTop: 10 }}>Estudio de mercado</Text>
            <Text style={{ fontSize: 20, color: C.texto, marginTop: 14 }}>{d.titulo}</Text>
            {d.sujeto && <Text style={{ fontSize: 12, color: C.gris, marginTop: 6 }}>{d.sujeto.operacion === 'Rentar' ? 'En renta' : d.sujeto.operacion === 'Vender' ? 'En venta' : 'En venta y renta'}</Text>}
            <Text style={{ fontSize: 12, color: C.gris, marginTop: 24 }}>{fecha}</Text>
          </View>
        </View>
        <View style={{ backgroundColor: C.jade, padding: 26 }}>
          <Text style={{ color: C.marfil, fontSize: 13 }}>Tu próximo espacio en Guatemala.</Text>
        </View>
      </Page>

      {/* 2) Resumen */}
      <Page size="A4" style={st.pagina}>
        <Cabecera fecha={fecha} titulo="Estudio de mercado" />
        <Text style={st.h1}>Resumen</Text>
        <Text style={st.gris}>{d.titulo}</Text>

        {r.pocos && <Text style={st.aviso}>{r.nota}. Con menos de 3 comparables no se calcula un precio sugerido.</Text>}

        {r.sugerido && (
          <View style={{ ...st.tarjeta, marginTop: 14, backgroundColor: C.jade, borderColor: C.jade }}>
            <Text style={{ color: C.champan, fontSize: 9, letterSpacing: 1, textTransform: 'uppercase', fontFamily: 'Helvetica-Bold' }}>
              {esVenta ? 'Precio sugerido de venta' : 'Renta mensual sugerida'}
            </Text>
            <Text style={{ color: C.blanco, fontFamily: 'Helvetica-Bold', fontSize: 32, marginTop: 4 }}>{dinero(r.sugerido.recomendado, m)}{esVenta ? '' : ' / mes'}</Text>
            <Text style={{ color: C.marfil, fontSize: 10, marginTop: 4 }}>
              Rango razonable: {dinero(r.sugerido.minimo, m)} a {dinero(r.sugerido.maximo, m)}
            </Text>
          </View>
        )}

        <View style={st.kpis}>
          <View style={st.kpi}>
            <Text style={st.kpiEt}>{esVenta ? 'Precio por m² del mercado' : 'Renta por m² del mercado'}</Text>
            <Text style={st.kpiV}>{r.medianaM2 != null ? dinero(r.medianaM2, m) : 'No disponible'}</Text>
            <Text style={st.kpiS}>{r.promedioM2 != null ? `Mediana · promedio ${dinero(r.promedioM2, m)}` : ''}</Text>
          </View>
          <View style={st.kpi}>
            <Text style={st.kpiEt}>Rango de mercado por m²</Text>
            <Text style={st.kpiV}>{r.p25M2 != null && r.p75M2 != null ? `${numero(r.p25M2)} – ${numero(r.p75M2)}` : 'No disponible'}</Text>
            <Text style={st.kpiS}>Percentil 25 a 75 ({m})</Text>
          </View>
          <View style={st.kpi}>
            <Text style={st.kpiEt}>Posición de su precio actual</Text>
            <Text style={{ ...st.kpiV, fontSize: 12.5 }}>{r.posicionTexto}</Text>
            <Text style={st.kpiS}>{d.sujeto?.precio ? `Precio actual: ${dinero(d.sujeto.precio, m)}` : ''}</Text>
          </View>
          <View style={st.kpi}>
            <Text style={st.kpiEt}>Días publicados (promedio)</Text>
            <Text style={st.kpiV}>{r.diasTexto}</Text>
            <Text style={st.kpiS}>Solo con comparables que muestran su fecha</Text>
          </View>
          <View style={st.kpi}>
            <Text style={st.kpiEt}>Comparables usados</Text>
            <Text style={st.kpiV}>{r.usados}</Text>
            <Text style={st.kpiS}>{r.propiasUsadas} de INMOBO · {r.webUsadas} de portales públicos</Text>
          </View>
          {r.rentaRecomendadaM2 != null && (
            <View style={st.kpi}>
              <Text style={st.kpiEt}>Renta recomendada por m²</Text>
              <Text style={st.kpiV}>{dinero(r.rentaRecomendadaM2, m, 2)} / mes</Text>
              <Text style={st.kpiS}>{r.rentaVeredicto}</Text>
            </View>
          )}
        </View>

        <Text style={st.h2}>{esVenta ? 'Precio por m²: su propiedad contra el mercado' : 'Renta por m²: su propiedad contra el mercado'}</Text>
        <GraficoBarras sujetoM2={sujetoM2} comps={d.comparables} moneda={m} etiqueta={esVenta ? 'Precio por m²' : 'Renta mensual por m²'} />
        <Pie nota={TEXTO_NOTA} />
      </Page>

      {/* 3) Comparables */}
      <Page size="A4" style={st.pagina}>
        <Cabecera fecha={fecha} titulo="Estudio de mercado" />
        <Text style={st.h1}>Comparables</Text>
        <Text style={{ ...st.gris, marginBottom: 10 }}>Precios en {m === 'US$' ? 'dólares (US$)' : 'quetzales (Q)'}; los anuncios en otra moneda se convirtieron al tipo de cambio de referencia del Banguat (Q{numero(r.tipoCambio, 2)} por US$1).</Text>
        <View style={{ ...st.filaTabla, ...st.filaCab }}>
          {COLS.map((c) => <Text key={c.k} style={{ ...st.celda, width: `${c.w}%`, color: C.blanco, fontFamily: 'Helvetica-Bold' }}>{c.t}</Text>)}
        </View>
        {d.comparables.map((c, i) => (
          <View key={i} style={{ ...st.filaTabla, backgroundColor: i % 2 ? C.marfil : C.blanco }} wrap={false}>
            <Text style={{ ...st.celda, width: '11%' }}>{c.tipo}</Text>
            <Text style={{ ...st.celda, width: '13%' }}>{c.zona}</Text>
            <Text style={{ ...st.celda, width: '7%' }}>{numero(c.m2)}</Text>
            <Text style={{ ...st.celda, width: '6%' }}>{c.dormitorios ?? '—'}</Text>
            <Text style={{ ...st.celda, width: '15%' }}>{dinero(c.precio, m)}</Text>
            <Text style={{ ...st.celda, width: '12%' }}>{dinero(c.precioM2, m)}</Text>
            <Text style={{ ...st.celda, width: '8%' }}>{c.dias ?? 'N/D'}</Text>
            {c.url
              ? <Link src={c.url} style={{ ...st.celda, width: '28%', color: C.esmeralda }}>{c.portal}</Link>
              : <Text style={{ ...st.celda, width: '28%' }}>{c.portal}</Text>}
          </View>
        ))}
        {!d.comparables.length && <Text style={{ marginTop: 12 }}>No hay comparables disponibles.</Text>}
        <Pie nota={TEXTO_NOTA} />
      </Page>

      {/* 4) Mapa por zona (se omite si no hay ubicaciones confiables) */}
      {puntosMapa.length >= 2 && (
        <Page size="A4" style={st.pagina}>
          <Cabecera fecha={fecha} titulo="Estudio de mercado" />
          <Text style={st.h1}>Mapa por zona</Text>
          <Text style={{ ...st.gris, marginBottom: 12 }}>Esquema aproximado por zona o colonia, no a escala. No muestra direcciones exactas.</Text>
          <Mapa puntos={puntosMapa} />
          <Pie nota={TEXTO_NOTA} />
        </Page>
      )}

      {/* 5) Metodología */}
      <Page size="A4" style={st.pagina}>
        <Cabecera fecha={fecha} titulo="Estudio de mercado" />
        <Text style={st.h1}>Metodología y nota</Text>
        <Text style={{ lineHeight: 1.5 }}>
          Reunimos propiedades de INMOBO y anuncios vigentes de portales públicos del mismo tipo y zona, con un tamaño parecido. Se descartan los anuncios sin precio o sin metros cuadrados. Los metros en varas² se convierten a m² (1 vara² = 0.6987 m²) y los precios en otra moneda se convierten con el tipo de cambio de referencia del Banguat.
        </Text>
        <Text style={{ ...st.h2 }}>Cómo se calcula</Text>
        <Text style={{ lineHeight: 1.5 }}>
          • Precio por m² de cada comparable = precio ÷ m² de construcción.{'\n'}
          • Mercado: mediana y promedio del precio por m²; rango entre los percentiles 25 y 75.{'\n'}
          • Precio sugerido: el rango y la mediana del mercado multiplicados por los m² de la propiedad.{'\n'}
          • Posición: cuánto se aleja su precio actual del precio recomendado.{'\n'}
          • Con menos de 3 comparables no se calcula un precio sugerido: un asesor revisa el estudio a mano.
        </Text>
        <View style={{ ...st.tarjeta, marginTop: 18 }}>
          <Text style={{ fontFamily: 'Helvetica-Bold', color: C.jade, marginBottom: 4 }}>{TEXTO_NOTA}</Text>
          <Text style={st.gris}>Es una referencia para fijar un precio de salida; no sustituye a un avalúo profesional.</Text>
        </View>
        <Text style={st.h2}>Contacto</Text>
        <Text>INMOBO · Bienes Raíces Guatemala</Text>
        {whatsTexto !== '' && <Text style={{ marginTop: 3 }}>WhatsApp: {whatsTexto}</Text>}
        <Text style={{ marginTop: 3, color: C.gris }}>Tu próximo espacio en Guatemala.</Text>
        <Pie nota={TEXTO_NOTA} />
      </Page>
    </Document>
  );
}

export async function generarPdf(d: DatosPdf): Promise<Buffer> {
  return renderToBuffer(<DocumentoEstudio d={d} />);
}
