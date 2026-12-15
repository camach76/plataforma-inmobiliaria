/**
 * Definición de los dos formularios, portada de referencia/formularios.js.
 * IMPORTANTE: el texto de cada pregunta (`t`) es la llave que lee el motor de Sintonía.
 * No se debe cambiar sin cambiar también el motor.
 */

export type TipoCampo =
  | 'texto' | 'tel' | 'email' | 'numero' | 'parrafo' | 'una' | 'varias' | 'escala' | 'grid'
  | 'dinero' // monto con selector Q / US$ y comas
  | 'lista' // desplegable del 1 al 10 y "10+"
  | 'tel8' // teléfono de Guatemala: 8 dígitos con +502 fijo
  | 'medida' // número + unidad (m² / varas²)
  | 'casilla' // una casilla de verificación ("Sí" si está marcada)
  | 'nota' // texto informativo, no es una pregunta
  | 'banco'; // lista de bancos + "Otro"

export type Campo = {
  t: string;
  tipo: TipoCampo;
  req?: boolean;
  ayuda?: string;
  ops?: string[];
  medio?: boolean;
  tercio?: boolean;
  bajo?: string; // escala
  alto?: string; // escala
  filas?: string[]; // grid
  cols?: string[]; // grid
  /** Solo se muestra (y se pide) si esto da verdadero con lo que ya respondió. */
  si?: (r: Resp) => boolean;
  /** Texto que se ve en pantalla, si es distinto de la llave `t`. */
  etiqueta?: string;
  /** No se dibuja: lo llena otro control (por ejemplo la moneda de un monto). */
  oculto?: boolean;
  /** No viene del formulario: lo calcula el servidor. */
  derivado?: boolean;
  moneda?: string; // dinero: llave donde se guarda la moneda (por defecto "<t> [moneda]")
  unidad?: string; // medida: llave donde se guarda la unidad
  adjunto?: 'avaluo' | 'estudio'; // pregunta Sí/No que permite subir un archivo opcional
  excluyente?: string; // varias: opción que borra las demás ("Todos los días")
  filtrarOps?: (r: Resp) => string[]; // opciones que se muestran según lo respondido
  min?: number;
  max?: number;
  entero?: boolean;
  texto?: string; // nota
};

export type Paso = { titulo: string; fotos?: boolean; campos: Campo[] };
export type Formulario = { titulo: string; intro: string; pasos: Paso[] };

export const ZONAS = [
  'Zona 1', 'Zona 4', 'Zona 9', 'Zona 10', 'Zona 13', 'Zona 14', 'Zona 15', 'Zona 16',
  'Carretera a El Salvador', 'Muxbal / Santa Catarina Pinula', 'Fraijanes', 'San José Pinula',
  'Mixco / San Cristóbal', 'Antigua Guatemala y alrededores', 'Villa Nueva', 'Interior del país',
];
export const TIPOS = ['Casa', 'Casa en condominio', 'Apartamento', 'Terreno', 'Finca', 'Local u oficina'];
export const AMBIENTES = [
  'Estudio / oficina en casa', 'Cuarto de servicio', 'Family room', 'Bodega',
  'Terraza', 'Jardín', 'Piscina', 'Área de BBQ', 'Cuarto de lavandería', 'Walk-in closet',
];
export const AMENIDADES = [
  'Club house', 'Gimnasio', 'Áreas verdes', 'Canchas deportivas',
  'Juegos infantiles', 'Piscina comunitaria', 'Senderos', 'Salón de eventos',
];
/** Llaves de respuesta que usa un campo (la cuadrícula usa una llave por fila, el monto una para su moneda). */
export function llavesDe(c: Campo): string[] {
  if (c.tipo === 'nota') return [];
  if (c.tipo === 'grid') return c.filas!.map((f) => `${c.t} [${f}]`);
  if (c.tipo === 'dinero') return [c.t, llaveMoneda(c)];
  if (c.tipo === 'medida') return [c.t, c.unidad ?? `${c.t} [unidad]`];
  return [c.t];
}
export const llaveMoneda = (c: Campo) => c.moneda ?? `${c.t} [moneda]`;

/** ¿Se muestra este campo con las respuestas actuales? */
export const visible = (c: Campo, r: Resp) => !c.si || c.si(r);

/**
 * Quita las respuestas de campos que quedaron ocultos (por ejemplo, el banco si ya dijo que no hay hipoteca).
 * Se evalúa en orden, así que un campo oculto también oculta los que dependen de él.
 */
export function limpiarOcultos(def: Formulario, r: Resp): Resp {
  const sal: Resp = { ...r };
  for (const paso of def.pasos) {
    for (const c of paso.campos) {
      if (c.oculto || visible(c, sal)) continue;
      // La moneda/unidad compartida con otro campo (por ejemplo "Moneda") se queda
      const propias = (c.tipo === 'dinero' && c.moneda) || (c.tipo === 'medida' && c.unidad) ? [c.t] : llavesDe(c);
      for (const k of propias) delete sal[k];
    }
  }
  return sal;
}

export const GRID_AMB = '¿Qué tan importante es cada ambiente?';

type Extra = Partial<Omit<Campo, 't' | 'tipo'>>;
const F = (t: string, tipo: TipoCampo, extra: Extra = {}): Campo => ({ t, tipo, ...extra });

export const FORM_COMPRADOR: Formulario = {
  titulo: 'Encuentre su Sintonía',
  intro: 'Cuéntenos cómo vive y qué busca. Al terminar le mostramos las propiedades con más Sintonía con usted.',
  pasos: [
    { titulo: 'Sus datos', campos: [
      F('Nombre completo', 'texto', { req: true }),
      F('Número de WhatsApp', 'tel', { req: true, ayuda: 'Con código de país. Ejemplo: 502 5555 1234' }),
      F('Correo electrónico', 'email', { req: true }),
      F('¿Cómo prefiere que lo contactemos?', 'varias', { req: true, ops: ['WhatsApp', 'Llamada', 'Correo'] }),
      F('¿En qué horario prefiere que lo contactemos?', 'una', { req: true, ops: ['Mañana (8:00 a 12:00)', 'Tarde (12:00 a 17:00)', 'Noche (17:00 a 20:00)', 'Cualquier horario'] }),
      F('¿Busca para usted o en nombre de alguien más?', 'una', { req: true, ops: ['Para mí / mi familia', 'Para una empresa', 'Para un familiar', 'Como inversionista'] }),
    ] },
    { titulo: 'Qué busca', campos: [
      F('¿Busca comprar o rentar?', 'una', { req: true, ops: ['Comprar', 'Rentar', 'Cualquiera de las dos'] }),
      F('¿Qué tipo de propiedad busca?', 'varias', { req: true, ops: TIPOS }),
      F('¿Para qué la usaría?', 'una', { req: true, ops: ['Vivienda principal', 'Segunda vivienda / fin de semana', 'Inversión para rentar', 'Oficina o negocio'] }),
      F('Moneda de su presupuesto', 'una', { req: true, ops: ['Quetzales (Q)', 'Dólares (US$)'] }),
      F('Presupuesto mínimo', 'numero', { req: true, ayuda: 'Si es renta, el monto mensual', medio: true }),
      F('Presupuesto máximo', 'numero', { req: true, medio: true }),
      F('¿Para cuándo necesita mudarse o cerrar el trato?', 'una', { req: true, ops: ['Menos de 3 meses', 'De 3 a 6 meses', 'De 6 a 12 meses', 'Sin prisa, si aparece la correcta'] }),
    ] },
    { titulo: 'Dónde', campos: [
      F('¿En qué zonas o municipios sí buscaría?', 'varias', { req: true, ops: ZONAS }),
      F('¿Hay zonas que descarta por completo?', 'varias', { ops: ZONAS }),
      F('¿Qué tipo de ubicación busca?', 'una', { req: true, ops: ['Condominio cerrado con garita', 'Residencial con garita', 'Calle abierta', 'Me es indiferente'] }),
      F('¿Qué amenidades le gustaría que tuviera el condominio?', 'varias', { ops: AMENIDADES }),
      F('Cuota de mantenimiento mensual máxima que aceptaría', 'numero', { ayuda: 'En la misma moneda de su presupuesto' }),
      F('¿A qué lugares se traslada a diario y cuánto tiempo máximo aceptaría de camino?', 'parrafo', { ayuda: 'Ejemplo: oficina en zona 10, máximo 30 min; colegio en Carretera a El Salvador, máximo 20 min' }),
    ] },
    { titulo: 'La propiedad', campos: [
      F('Dormitorios (mínimo)', 'numero', { req: true, tercio: true }),
      F('Baños completos (mínimo)', 'numero', { req: true, tercio: true }),
      F('Parqueos (mínimo)', 'numero', { req: true, tercio: true }),
      F('Metros cuadrados de construcción que busca (aproximado)', 'numero', { medio: true }),
      F('Metros cuadrados de terreno que busca (aproximado)', 'numero', { medio: true }),
      F('Niveles', 'una', { ops: ['Una sola planta', 'Dos o más niveles', 'Me es indiferente'] }),
      F('¿En qué estado aceptaría la propiedad?', 'varias', { req: true, ops: ['Lista para habitar', 'Para remodelar', 'En planos o preventa'] }),
      F('¿Amueblada?', 'una', { ops: ['Amueblada', 'Sin amueblar', 'Me es indiferente'] }),
    ] },
    { titulo: 'Espacios', campos: [
      F(GRID_AMB, 'grid', { req: true, filas: AMBIENTES, cols: ['Indispensable', 'Deseable', 'No me importa'], ayuda: 'Indispensable: si no lo tiene, no quiere verla.' }),
      F('Vista', 'escala', { bajo: 'No me importa', alto: 'Muy importante' }),
      F('Iluminación natural', 'escala', { bajo: 'No me importa', alto: 'Muy importante' }),
      F('Privacidad (no colindar con vecinos)', 'escala', { bajo: 'No me importa', alto: 'Muy importante' }),
      F('¿Qué estilo de casa le gusta más?', 'una', { ops: ['Moderno / contemporáneo', 'Minimalista', 'Colonial', 'Mediterráneo', 'Rústico / campestre', 'Me es indiferente'] }),
    ] },
    { titulo: 'Su vida y forma de pago', campos: [
      F('Cuéntenos cómo es un día normal en su casa ideal', 'parrafo', { ayuda: 'Quiénes viven, si trabajan desde casa, si reciben visitas…' }),
      F('¿Tiene mascotas? ¿De qué tipo y tamaño?', 'texto'),
      F('¿Alguien en la familia necesita accesibilidad (sin gradas, elevador)?', 'una', { ops: ['Sí', 'No'] }),
      F('¿Cómo pagaría la propiedad?', 'una', { req: true, ops: ['Contado', 'Crédito bancario', 'Mixto (enganche + crédito)'] }),
      F('Si es con crédito, ¿ya tiene precalificación bancaria?', 'una', { ops: ['Sí', 'No, pero quiero tramitarla', 'No aplica'] }),
      F('¿Necesita vender otra propiedad antes de comprar?', 'una', { req: true, ops: ['Sí', 'No'] }),
      F('¿Le interesa tener acceso a propiedades exclusivas (no publicadas)?', 'una', { ops: ['Sí', 'No por ahora'] }),
    ] },
  ],
};

/* ------------------------------------------------------------------ */
/* Formulario del propietario (Fase 1, reunión con el equipo INMOBO)    */
/* ------------------------------------------------------------------ */

export const MONEDAS = ['Quetzales (Q)', 'Dólares (US$)'];
export const BANCOS_BASE = ['Banco Industrial', 'BAM', 'BAC Credomatic', 'G&T Continental', 'Banco Promerica'];
export const OPCION_OTRO_BANCO = 'Otro';
export const ESTADO_PLANOS = 'En planos o preventa'; // mismo texto que el formulario del comprador (lo lee el motor)

/** Respuestas a medida que el propietario las escribe (las casillas múltiples son arreglos). */
export type Valor = string | number | string[] | null | undefined;
export type Resp = Record<string, Valor>;

const txt = (r: Resp, k: string) => String(r[k] ?? '');

export const K_VISIBILIDAD = '¿Cómo quiere publicar su propiedad?';
export const K_OPERACION = '¿Quiere vender o rentar?';
export const OP_ABIERTA = 'Abierta al público';
export const OP_EXCLUSIVA = 'Exclusiva INMOBO';
export const OP_EXCLUSIVA_VIEJA = 'Exclusiva ATRIO'; // como quedó guardada en las respuestas de antes del cambio de marca

export const incluyeVenta = (r: Resp) => ['Vender', 'Cualquiera de las dos'].includes(txt(r, K_OPERACION));
export const incluyeRenta = (r: Resp) => ['Rentar', 'Cualquiera de las dos'].includes(txt(r, K_OPERACION));
export const esOpcionExclusiva = (v: unknown) => v === OP_EXCLUSIVA || v === OP_EXCLUSIVA_VIEJA;
export const esExclusiva = (r: Resp) => esOpcionExclusiva(txt(r, K_VISIBILIDAD));
const esTerreno = (r: Resp) => txt(r, 'Tipo de propiedad') === 'Terreno';
const noEsTerreno = (r: Resp) => !esTerreno(r);
/** El IUSI solo se pide en locales, oficinas, bodegas y comerciales. */
export const esComercial = (r: Resp) => txt(r, 'Tipo de propiedad') === 'Local u oficina';
const sinDocsNiEstudio = (r: Resp) => txt(r, '¿Cuenta con avalúo?') === 'No' && txt(r, '¿Tiene estudio de mercado?') === 'No';

const DOCUMENTOS = [
  'Escritura o certificación del Registro', 'Último recibo de IUSI', 'DPI del propietario',
  'Poder del representante (si aplica)', 'Solvencia de cuota del condominio', 'Planos',
];

export const FORM_PROPIETARIO: Formulario = {
  titulo: 'Venda o rente su propiedad',
  intro: 'Registre su propiedad y la comparamos con los compradores que ya tenemos. El precio mínimo, la dirección y el nombre del edificio nunca se publican.',
  pasos: [
    { titulo: 'Cómo publicar', campos: [
      F(K_VISIBILIDAD, 'una', { req: true, ops: [OP_ABIERTA, OP_EXCLUSIVA],
        ayuda: 'Abierta al público: aparece en nuestro catálogo. Exclusiva INMOBO: servicio completo incluido en la comisión del 5%, sin cobro aparte.' }),
      F('nota-exclusiva-significado', 'nota', { texto: 'Exclusiva no significa que nadie más la pueda vender: significa que todo pasa por INMOBO, aunque se comparta con otros asesores.' }),
      F('nota-exclusiva-incluye', 'nota', { si: esExclusiva, texto: 'Su servicio exclusivo incluye, dentro de la comisión del 5% y sin cobro aparte:\n• Estudio de mercado\n• Revisión registral\n• Visita de campo\n• Fotos profesionales\n• Abogado aliado con tarifa especial (opcional)\nSe firma un contrato de exclusividad. Su propiedad no aparece en el catálogo público.' }),
      F('¿Tiene abogado de confianza?', 'una', { si: esExclusiva, ops: ['Sí', 'No, quiero el abogado aliado de INMOBO'] }),
    ] },
    { titulo: 'Sus datos', campos: [
      F('Nombre completo', 'texto', { req: true }),
      F('Número de WhatsApp', 'tel8', { req: true, ayuda: 'Solo los 8 números, sin código de país.' }),
      F('Correo electrónico', 'email', { req: true, ayuda: 'Ejemplo: nombre@correo.com' }),
      F('¿Cuál es su relación con la propiedad?', 'una', { req: true, ops: ['Soy el propietario', 'Apoderado', 'Familiar del propietario', 'Representante de una sociedad'] }),
      // En exclusiva no se pregunta: se guarda "Servicio integral hasta el cierre" (ver lib/propietario.ts)
      F('¿Qué tipo de servicio le interesa?', 'una', { req: true, si: (r) => !esExclusiva(r), ops: ['Publicar por mi cuenta (autónomo)', 'Asesoría parcial', 'Servicio integral hasta el cierre', 'Quiero que me expliquen'] }),
      F('¿Está publicada con otra inmobiliaria o en redes sociales?', 'una', { req: true, ops: ['No', 'Sí, sin exclusividad', 'Sí, con exclusividad'] }),
      F('¿Acepta que la compartamos con otros asesores para venderla más rápido?', 'una', { req: true, ops: ['Sí', 'No', 'Quiero que me expliquen'] }),
    ] },
    { titulo: 'Operación y precio', campos: [
      F(K_OPERACION, 'una', { req: true, ops: ['Vender', 'Rentar', 'Cualquiera de las dos'] }),
      // Venta
      F('Moneda', 'una', { oculto: true, ops: MONEDAS }),
      F('Precio que espera', 'dinero', { etiqueta: 'Precio de venta', moneda: 'Moneda', req: true, si: incluyeVenta, medio: true }),
      F('Precio mínimo que aceptaría', 'dinero', { moneda: 'Moneda', req: true, si: incluyeVenta, medio: true, ayuda: 'Confidencial: nunca se muestra' }),
      // Renta
      F('Moneda de la renta', 'una', { oculto: true, ops: MONEDAS }),
      F('Renta mensual', 'dinero', { moneda: 'Moneda de la renta', req: true, si: incluyeRenta, medio: true }),
      F('¿La renta incluye mantenimiento?', 'una', { req: true, si: incluyeRenta, ops: ['Sí', 'No'], medio: true }),
      F('¿Se renta amueblada?', 'una', { req: true, si: incluyeRenta, ops: ['Amueblada', 'Semi amueblada', 'Sin amueblar'] }),
      F('¿Para cuándo necesita cerrar?', 'una', { req: true, ops: ['Menos de 3 meses', 'De 3 a 6 meses', 'De 6 a 12 meses', 'Sin prisa'] }),
      F('¿Acepta compradores con crédito bancario?', 'una', { req: true, si: incluyeVenta, ops: ['Sí', 'No'] }),
      F('¿Aceptaría permuta?', 'una', { req: true, si: incluyeVenta, ops: ['Sí', 'No', 'Depende'] }),
      // Avalúo y estudio de mercado
      F('¿Cuenta con avalúo?', 'una', { req: true, ops: ['Sí', 'No'], adjunto: 'avaluo', medio: true, ayuda: 'Si tiene el archivo, puede subirlo (es opcional).' }),
      F('¿Tiene estudio de mercado?', 'una', { req: true, ops: ['Sí', 'No'], adjunto: 'estudio', medio: true, ayuda: 'Si tiene el archivo, puede subirlo (es opcional).' }),
      F('¿Desea que INMOBO le haga un estudio de mercado para definir el precio?', 'una', { si: (r) => !esExclusiva(r) && sinDocsNiEstudio(r), ops: ['Sí', 'No'] }),
      F('nota-estudio-incluido', 'nota', { si: (r) => esExclusiva(r) && sinDocsNiEstudio(r), texto: 'Estudio de mercado: incluido en su servicio exclusivo.' }),
      // Hipoteca
      F('¿Tiene hipoteca o gravamen vigente?', 'una', { req: true, ops: ['Sí', 'No'] }),
      F('¿Con qué banco?', 'banco', { req: true, si: (r) => txt(r, '¿Tiene hipoteca o gravamen vigente?') === 'Sí', ayuda: 'No le pedimos el monto.' }),
      F('¿Cuál otro banco?', 'texto', { req: true, si: (r) => txt(r, '¿Tiene hipoteca o gravamen vigente?') === 'Sí' && txt(r, '¿Con qué banco?') === OPCION_OTRO_BANCO }),
    ] },
    { titulo: 'Ubicación y gastos', campos: [
      F('Tipo de propiedad', 'una', { req: true, ops: TIPOS }),
      F('Zona o municipio', 'una', { req: true, ops: ZONAS }),
      F('Dirección exacta', 'texto', { req: true, ayuda: 'Confidencial: solo para coordinar visitas' }),
      F('Nombre del condominio o edificio', 'texto', { ayuda: 'Solo lo ve el equipo INMOBO, no se publica.' }),
      F('Seguridad', 'una', { req: true, ops: ['Condominio cerrado con garita', 'Residencial con garita', 'Calle abierta'] }),
      F('Amenidades del condominio', 'varias', { ops: AMENIDADES }),
      F('Cuota de mantenimiento mensual', 'dinero', { medio: true }),
      F('Promedio mensual de luz', 'dinero', { medio: true, ayuda: 'Opcional' }),
      F('El agua está incluida en el mantenimiento', 'casilla'),
      F('Promedio mensual de agua', 'dinero', { si: (r) => !r['El agua está incluida en el mantenimiento'], medio: true, ayuda: 'Opcional' }),
    ] },
    { titulo: 'La propiedad', campos: [
      F('Dormitorios', 'lista', { req: true, tercio: true, si: noEsTerreno }),
      F('Baños completos', 'lista', { req: true, tercio: true, si: noEsTerreno }),
      F('Medios baños', 'numero', { tercio: true, si: noEsTerreno, entero: true, max: 20 }),
      F('Parqueos', 'lista', { req: true, tercio: true, si: noEsTerreno }),
      F('Metros cuadrados de construcción', 'numero', { req: true, medio: true, si: noEsTerreno, ayuda: 'Solo en m²' }),
      F('Terreno', 'medida', { req: true, medio: true, unidad: 'Unidad del terreno',
        si: (r) => !['Apartamento', 'Local u oficina'].includes(txt(r, 'Tipo de propiedad')), ayuda: 'En m² o en varas²' }),
      F('Unidad del terreno', 'una', { oculto: true, ops: ['m²', 'varas²'] }),
      F('Metros cuadrados de terreno', 'numero', { derivado: true }), // lo calcula el servidor (siempre en m²)
      F('Niveles', 'numero', { req: true, medio: true, si: noEsTerreno, entero: true, min: 1, max: 20 }),
      F('Año de construcción', 'numero', { req: true, medio: true, si: noEsTerreno, entero: true, min: 1800, max: 2100 }),
      F('¿Ha tenido remodelaciones?', 'una', { si: noEsTerreno, ops: ['Sí', 'No'] }),
      F('Última remodelación', 'numero', { req: true, medio: true, entero: true, min: 1800, max: 2100, ayuda: 'Año',
        si: (r) => noEsTerreno(r) && txt(r, '¿Ha tenido remodelaciones?') === 'Sí' }),
      F('¿Qué se remodeló?', 'texto', { req: true, medio: true, si: (r) => noEsTerreno(r) && txt(r, '¿Ha tenido remodelaciones?') === 'Sí' }),
      F('Nombre del arquitecto', 'texto', { medio: true, ayuda: 'Opcional' }),
      F('¿Posee planos?', 'una', { medio: true, ops: ['Sí', 'No'] }),
      F('Estado de la propiedad', 'una', { req: true, ops: ['Lista para habitar', 'Necesita remodelación', ESTADO_PLANOS] }),
      F('¿Es cesión de derechos?', 'una', { req: true, si: (r) => txt(r, 'Estado de la propiedad') === ESTADO_PLANOS, ops: ['Sí', 'No'] }),
      // Si también se renta, vale la respuesta de "¿Se renta amueblada?" (ver lib/propietario.ts)
      F('¿Se entrega amueblada?', 'una', { req: true, si: (r) => incluyeVenta(r) && !incluyeRenta(r), ops: ['Sí', 'No', 'Parcialmente'] }),
    ] },
    { titulo: 'Espacios', campos: [
      F('¿Qué ambientes tiene?', 'varias', { ops: AMBIENTES }),
      F('Vista', 'escala', { bajo: 'Ninguna', alto: 'Espectacular' }),
      F('Iluminación natural', 'escala', { bajo: 'Poca', alto: 'Mucha' }),
      F('Privacidad', 'escala', { bajo: 'Colinda con vecinos', alto: 'Totalmente privada' }),
      F('Si es renta: ¿se permiten mascotas?', 'una', { si: incluyeRenta, etiqueta: '¿Se permiten mascotas?', ops: ['Sí', 'No', 'Solo pequeñas', 'No aplica'] }),
      F('Accesibilidad', 'varias', { ops: ['Acceso para silla de ruedas', 'Elevador', 'Dormitorio en primer nivel'] }),
      F('¿Qué es lo que más le gusta de vivir ahí?', 'parrafo', { ayuda: 'Lo usamos para describirla a los compradores correctos' }),
    ] },
    { titulo: 'Visitas', campos: [
      F('¿Qué días se puede visitar?', 'varias', { req: true, excluyente: 'Todos los días',
        ops: ['Todos los días', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'] }),
      F('¿En qué horario?', 'varias', { req: true, ops: ['Mañana', 'Tarde', 'Noche'] }),
      F('¿Quién abre la propiedad para las visitas?', 'una', { req: true, ops: ['Yo', 'Un familiar', 'Personal de servicio', 'Inquilino actual', 'Dejo llave con ustedes'] }),
    ] },
    { titulo: 'Fotos y documentos', fotos: true, campos: [
      F('Las fotos las subiré después', 'casilla', { ayuda: 'Puede continuar sin fotos. Quedará pendiente y le damos un link para subirlas cuando quiera.' }),
      F('Quiero que INMOBO tome fotos profesionales', 'casilla', { si: (r) => !esExclusiva(r) }),
      F('nota-fotos-incluidas', 'nota', { si: esExclusiva, texto: 'Fotos profesionales: incluidas en su servicio exclusivo.' }),
      F('¿Qué documentos tiene disponibles?', 'varias', {
        ops: DOCUMENTOS,
        // El recibo de IUSI solo se pide en comerciales
        filtrarOps: (r) => DOCUMENTOS.filter((d) => d !== 'Último recibo de IUSI' || esComercial(r)),
      }),
    ] },
  ],
};

export const MAX_FOTOS = 30;
export const MIN_FOTOS_RECOMENDADAS = 15;
