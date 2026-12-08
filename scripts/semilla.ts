/**
 * npm run semilla
 * Carga 6 propiedades DE EJEMPLO (ids EJ0001 a EJ0006) con fotos de muestra dibujadas
 * por este script (no son fotos reales). Se puede correr varias veces: borra los
 * ejemplos anteriores y los vuelve a crear. No toca propiedades reales.
 */
import { createClient } from '@supabase/supabase-js';

try { process.loadEnvFile('.env.local'); } catch { /* las variables pueden venir del sistema */ }

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const llave = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !llave) {
  console.error('Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en .env.local');
  process.exit(1);
}
const db = createClient(url, llave, { auth: { persistSession: false } });
const TC = Number(process.env.TIPO_CAMBIO || 7.7);

type R = Record<string, string | number>;
type Ej = { id: string; paleta: [string, string, string]; r: R };

const AM = ['Club house', 'Áreas verdes', 'Gimnasio', 'Piscina comunitaria', 'Canchas deportivas', 'Juegos infantiles', 'Senderos', 'Salón de eventos'];

const EJEMPLOS: Ej[] = [
  { id: 'EJ0001', paleta: ['#e9e1d2', '#cdbfa6', '#a8834d'], r: {
    '¿Quiere vender o rentar?': 'Vender', 'Moneda': 'Dólares (US$)', 'Precio que espera': 595000,
    'Tipo de propiedad': 'Casa en condominio', 'Zona o municipio': 'Carretera a El Salvador',
    'Nombre del condominio o residencial (si aplica)': 'Condominio Las Colinas (ejemplo)', 'Seguridad': 'Condominio cerrado con garita',
    'Amenidades del condominio': [AM[0], AM[1], AM[2]].join(', '), 'Cuota de mantenimiento mensual': 450,
    'Dormitorios': 4, 'Baños completos': 4, 'Medios baños': 1, 'Parqueos': 3,
    'Metros cuadrados de construcción': 380, 'Metros cuadrados de terreno': 420, 'Niveles': 2,
    'Año de construcción o de la última remodelación': 2021, 'Estado de la propiedad': 'Lista para habitar', '¿Se entrega amueblada?': 'No',
    '¿Qué ambientes tiene?': 'Estudio / oficina en casa, Cuarto de servicio, Family room, Terraza, Jardín, Área de BBQ, Walk-in closet',
    'Vista': 4, 'Iluminación natural': 5, 'Privacidad': 4,
    '¿Qué es lo que más le gusta de vivir ahí?': 'Ejemplo: las mañanas con luz natural en el family room y la tranquilidad del condominio.' } },
  { id: 'EJ0002', paleta: ['#dfe5e3', '#aebfba', '#2f6f5e'], r: {
    '¿Quiere vender o rentar?': 'Vender', 'Moneda': 'Dólares (US$)', 'Precio que espera': 690000,
    'Tipo de propiedad': 'Casa', 'Zona o municipio': 'Zona 16', 'Seguridad': 'Residencial con garita',
    'Amenidades del condominio': AM[1], 'Cuota de mantenimiento mensual': 300,
    'Dormitorios': 4, 'Baños completos': 4, 'Medios baños': 1, 'Parqueos': 2,
    'Metros cuadrados de construcción': 410, 'Metros cuadrados de terreno': 360, 'Niveles': 3,
    'Año de construcción o de la última remodelación': 2018, 'Estado de la propiedad': 'Lista para habitar', '¿Se entrega amueblada?': 'Parcialmente',
    '¿Qué ambientes tiene?': 'Estudio / oficina en casa, Cuarto de servicio, Terraza, Jardín, Piscina, Cuarto de lavandería',
    'Vista': 5, 'Iluminación natural': 4, 'Privacidad': 3,
    '¿Qué es lo que más le gusta de vivir ahí?': 'Ejemplo: la vista a la ciudad desde la terraza al atardecer.' } },
  { id: 'EJ0003', paleta: ['#e4e2ea', '#b9b5c9', '#14202e'], r: {
    '¿Quiere vender o rentar?': 'Rentar', 'Moneda': 'Quetzales (Q)', 'Precio que espera': 15500,
    'Tipo de propiedad': 'Apartamento', 'Zona o municipio': 'Zona 14', 'Nombre del condominio o residencial (si aplica)': 'Torre Vista Alta (ejemplo)',
    'Seguridad': 'Condominio cerrado con garita', 'Amenidades del condominio': [AM[2], AM[3], AM[7]].join(', '), 'Cuota de mantenimiento mensual': 1800,
    'Dormitorios': 2, 'Baños completos': 2, 'Medios baños': 1, 'Parqueos': 2,
    'Metros cuadrados de construcción': 128, 'Niveles': 1,
    'Año de construcción o de la última remodelación': 2022, 'Estado de la propiedad': 'Lista para habitar', '¿Se entrega amueblada?': 'Sí',
    '¿Qué ambientes tiene?': 'Terraza, Cuarto de lavandería, Walk-in closet',
    'Vista': 5, 'Iluminación natural': 5, 'Privacidad': 4, 'Si es renta: ¿se permiten mascotas?': 'Solo pequeñas',
    'Accesibilidad': 'Sin gradas en el área principal, Elevador',
    '¿Qué es lo que más le gusta de vivir ahí?': 'Ejemplo: despertar con el amanecer sobre los volcanes.' } },
  { id: 'EJ0004', paleta: ['#ece3dc', '#c9ae9c', '#a8834d'], r: {
    '¿Quiere vender o rentar?': 'Vender', 'Moneda': 'Quetzales (Q)', 'Precio que espera': 3200000,
    'Tipo de propiedad': 'Casa en condominio', 'Zona o municipio': 'Fraijanes', 'Nombre del condominio o residencial (si aplica)': 'Hacienda El Roble (ejemplo)',
    'Seguridad': 'Condominio cerrado con garita', 'Amenidades del condominio': [AM[0], AM[1], AM[4], AM[5], AM[6]].join(', '), 'Cuota de mantenimiento mensual': 1200,
    'Dormitorios': 3, 'Baños completos': 3, 'Medios baños': 1, 'Parqueos': 2,
    'Metros cuadrados de construcción': 260, 'Metros cuadrados de terreno': 500, 'Niveles': 2,
    'Año de construcción o de la última remodelación': 2019, 'Estado de la propiedad': 'Lista para habitar', '¿Se entrega amueblada?': 'No',
    '¿Qué ambientes tiene?': 'Family room, Cuarto de servicio, Terraza, Jardín, Área de BBQ',
    'Vista': 3, 'Iluminación natural': 4, 'Privacidad': 5,
    '¿Qué es lo que más le gusta de vivir ahí?': 'Ejemplo: el aire fresco y el jardín donde juegan los niños.' } },
  { id: 'EJ0005', paleta: ['#e6ecdd', '#b5c4a0', '#2f6f5e'], r: {
    '¿Quiere vender o rentar?': 'Vender', 'Moneda': 'Dólares (US$)', 'Precio que espera': 1250000,
    'Tipo de propiedad': 'Casa', 'Zona o municipio': 'Antigua Guatemala y alrededores', 'Seguridad': 'Calle abierta',
    'Dormitorios': 5, 'Baños completos': 5, 'Medios baños': 2, 'Parqueos': 4,
    'Metros cuadrados de construcción': 620, 'Metros cuadrados de terreno': 1400, 'Niveles': 2,
    'Año de construcción o de la última remodelación': 2016, 'Estado de la propiedad': 'Lista para habitar', '¿Se entrega amueblada?': 'Sí',
    '¿Qué ambientes tiene?': 'Estudio / oficina en casa, Cuarto de servicio, Family room, Bodega, Terraza, Jardín, Piscina, Área de BBQ, Cuarto de lavandería',
    'Vista': 5, 'Iluminación natural': 4, 'Privacidad': 5,
    '¿Qué es lo que más le gusta de vivir ahí?': 'Ejemplo: sentarse en el corredor con vista al volcán de Agua.' } },
  { id: 'EJ0006', paleta: ['#ead9d3', '#c79d90', '#14202e'], r: {
    '¿Quiere vender o rentar?': 'Rentar', 'Moneda': 'Dólares (US$)', 'Precio que espera': 3500,
    'Tipo de propiedad': 'Apartamento', 'Zona o municipio': 'Zona 10', 'Nombre del condominio o residencial (si aplica)': 'Edificio Reforma 10 (ejemplo)',
    'Seguridad': 'Condominio cerrado con garita', 'Amenidades del condominio': [AM[2], AM[3]].join(', '), 'Cuota de mantenimiento mensual': 250,
    'Dormitorios': 3, 'Baños completos': 3, 'Medios baños': 0, 'Parqueos': 3,
    'Metros cuadrados de construcción': 210, 'Niveles': 1,
    'Año de construcción o de la última remodelación': 2023, 'Estado de la propiedad': 'Lista para habitar', '¿Se entrega amueblada?': 'Parcialmente',
    '¿Qué ambientes tiene?': 'Terraza, Cuarto de servicio, Walk-in closet, Cuarto de lavandería',
    'Vista': 4, 'Iluminación natural': 5, 'Privacidad': 3, 'Si es renta: ¿se permiten mascotas?': 'Sí',
    '¿Qué es lo que más le gusta de vivir ahí?': 'Ejemplo: estar a cinco minutos de todo, sin perder la calma del edificio.' } },
];

/** Dibuja una foto de muestra en SVG (escena 0 = fachada, 1 = sala, 2 = jardín). */
function svgFoto(paleta: [string, string, string], escena: number, etiqueta: string): string {
  const [c1, c2, acento] = paleta;
  const cuerpos = [
    `<path d="M120 400V250l180-120 180 120v150z" fill="#fff" opacity=".85"/><path d="M80 260l220-150 220 150" fill="none" stroke="${acento}" stroke-width="8"/><rect x="270" y="300" width="60" height="100" fill="${acento}" opacity=".8"/><rect x="170" y="290" width="60" height="50" fill="${c1}"/><rect x="370" y="290" width="60" height="50" fill="${c1}"/>`,
    `<rect x="60" y="300" width="480" height="100" fill="${c2}" opacity=".7"/><rect x="140" y="260" width="200" height="70" rx="14" fill="${acento}" opacity=".85"/><rect x="380" y="140" width="110" height="170" fill="#fff" opacity=".8"/><line x1="435" y1="140" x2="435" y2="310" stroke="${c2}" stroke-width="4"/><circle cx="110" cy="200" r="28" fill="#fff" opacity=".6"/>`,
    `<ellipse cx="300" cy="380" rx="260" ry="40" fill="${acento}" opacity=".35"/><rect x="150" y="260" width="12" height="130" fill="${acento}" opacity=".7"/><circle cx="156" cy="230" r="55" fill="${acento}" opacity=".6"/><rect x="430" y="280" width="10" height="110" fill="${acento}" opacity=".7"/><circle cx="435" cy="250" r="45" fill="${acento}" opacity=".5"/><rect x="230" y="320" width="140" height="50" rx="10" fill="#fff" opacity=".7"/>`,
  ];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 450" width="1200" height="900">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs>
<rect width="600" height="450" fill="url(#g)"/>${cuerpos[escena % 3]}
<text x="22" y="430" font-family="Georgia,serif" font-size="18" fill="#14202e" opacity=".55">${etiqueta} · foto de muestra</text></svg>`;
}

const ESCENAS = ['Fachada', 'Sala', 'Jardín'];

async function main() {
  // 1. Limpiar ejemplos anteriores
  const ids = EJEMPLOS.map((e) => e.id);
  const { data: viejas } = await db.from('fotos').select('ruta').in('propiedad_id', ids);
  if (viejas?.length) await db.storage.from('fotos').remove(viejas.map((f) => f.ruta));
  const { error: eBorrar } = await db.from('propiedades').delete().in('id', ids);
  if (eBorrar) throw new Error('No se pudo conectar o limpiar: ' + eBorrar.message);
  await db.from('historial').delete().eq('tipo', 'propiedad').in('ref_id', ids);

  for (const e of EJEMPLOS) {
    const r = e.r;
    const moneda = String(r['Moneda']);
    const precio = Number(r['Precio que espera']);
    const respuestas: R = {
      ...r,
      'Nombre completo': 'Propietario de ejemplo', 'Número de WhatsApp': '50200000000', 'Correo electrónico': 'ejemplo@ejemplo.com',
      'Precio mínimo que aceptaría': Math.round(precio * 0.92), 'Dirección exacta': 'Dirección de ejemplo (confidencial)',
      '¿Cómo quiere que se muestre?': 'Publicación abierta', '¿Acepta compradores con crédito bancario?': 'Sí',
    };
    const { error } = await db.from('propiedades').insert({
      id: e.id, estado: 'Publicada', estado_fecha: new Date().toISOString(), privado: false, respuestas,
      operacion: r['¿Quiere vender o rentar?'], tipo: r['Tipo de propiedad'], zona: r['Zona o municipio'],
      condominio: r['Nombre del condominio o residencial (si aplica)'] ?? null,
      moneda, precio, precio_q: /US/.test(moneda) ? Math.round(precio * TC) : precio,
      dormitorios: r['Dormitorios'], banos: r['Baños completos'], parqueos: r['Parqueos'],
      m2_construccion: r['Metros cuadrados de construcción'], m2_terreno: r['Metros cuadrados de terreno'] ?? null,
      propietario_nombre: 'EJEMPLO', propietario_telefono: null, propietario_correo: null,
    });
    if (error) throw new Error(`${e.id}: ${error.message}`);

    const filasFotos = [];
    for (let k = 0; k < 3; k++) {
      const ruta = `ejemplo/${e.id}/${k + 1}.svg`;
      const cuerpo = Buffer.from(svgFoto(e.paleta, k, ESCENAS[k]), 'utf8');
      const { error: eSub } = await db.storage.from('fotos').upload(ruta, cuerpo, { contentType: 'image/svg+xml', upsert: true });
      if (eSub) throw new Error(`Foto ${ruta}: ${eSub.message}`);
      filasFotos.push({ propiedad_id: e.id, ruta, orden: k });
    }
    const { error: eFotos } = await db.from('fotos').insert(filasFotos);
    if (eFotos) throw new Error(`${e.id} fotos: ${eFotos.message}`);
    await db.from('historial').insert({ tipo: 'propiedad', ref_id: e.id, estado_anterior: null, estado_nuevo: 'Publicada' });
    console.log(`✔ ${e.id} · ${r['Tipo de propiedad']} en ${r['Zona o municipio']}`);
  }
  console.log('\nListo: 6 propiedades de ejemplo cargadas. Abra http://localhost:3000');
}

main().catch((err) => { console.error('\nError:', err.message); process.exit(1); });
