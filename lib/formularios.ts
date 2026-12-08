/**
 * Definición de los dos formularios, portada de referencia/formularios.js.
 * IMPORTANTE: el texto de cada pregunta (`t`) es la llave que lee el motor de Sintonía.
 * No se debe cambiar sin cambiar también el motor.
 */

export type TipoCampo = 'texto' | 'tel' | 'email' | 'numero' | 'parrafo' | 'una' | 'varias' | 'escala' | 'grid';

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

export const FORM_PROPIETARIO: Formulario = {
  titulo: 'Venda o rente su propiedad',
  intro: 'Registre su propiedad y la comparamos con los compradores que ya tenemos. El precio mínimo y la dirección nunca se publican.',
  pasos: [
    { titulo: 'Sus datos', campos: [
      F('Nombre completo', 'texto', { req: true }),
      F('Número de WhatsApp', 'tel', { req: true }),
      F('Correo electrónico', 'email', { req: true }),
      F('¿Cuál es su relación con la propiedad?', 'una', { req: true, ops: ['Soy el propietario', 'Apoderado', 'Familiar del propietario', 'Representante de una sociedad'] }),
      F('¿Qué tipo de servicio le interesa?', 'una', { req: true, ops: ['Publicar por mi cuenta (autónomo)', 'Asesoría parcial', 'Servicio integral hasta el cierre', 'Quiero que me expliquen'] }),
      F('¿Está publicada con otra inmobiliaria o en redes sociales?', 'una', { req: true, ops: ['No', 'Sí, sin exclusividad', 'Sí, con exclusividad'] }),
      F('¿Acepta que la compartamos con otros asesores para venderla más rápido?', 'una', { req: true, ops: ['Sí', 'No', 'Quiero que me expliquen'] }),
    ] },
    { titulo: 'Operación y precio', campos: [
      F('¿Quiere vender o rentar?', 'una', { req: true, ops: ['Vender', 'Rentar', 'Cualquiera de las dos'] }),
      F('Moneda', 'una', { req: true, ops: ['Quetzales (Q)', 'Dólares (US$)'] }),
      F('Precio que espera', 'numero', { req: true, medio: true, ayuda: 'Si es renta, el monto mensual' }),
      F('Precio mínimo que aceptaría', 'numero', { req: true, medio: true, ayuda: 'Confidencial: nunca se muestra' }),
      F('¿Para cuándo necesita cerrar?', 'una', { req: true, ops: ['Menos de 3 meses', 'De 3 a 6 meses', 'De 6 a 12 meses', 'Sin prisa'] }),
      F('¿Acepta compradores con crédito bancario?', 'una', { req: true, ops: ['Sí', 'No'] }),
      F('¿Aceptaría permuta?', 'una', { req: true, ops: ['Sí', 'No', 'Depende'] }),
      F('¿Tiene hipoteca o gravamen vigente?', 'una', { req: true, ops: ['Sí', 'No'] }),
      F('¿Cómo quiere que se muestre?', 'una', { req: true, ops: ['Publicación abierta', 'Listado privado (solo compradores verificados)', 'Quiero que me aconsejen'] }),
    ] },
    { titulo: 'Ubicación', campos: [
      F('Tipo de propiedad', 'una', { req: true, ops: TIPOS }),
      F('Zona o municipio', 'una', { req: true, ops: ZONAS }),
      F('Dirección exacta', 'texto', { req: true, ayuda: 'Confidencial: solo para coordinar visitas' }),
      F('Nombre del condominio o residencial (si aplica)', 'texto'),
      F('Seguridad', 'una', { req: true, ops: ['Condominio cerrado con garita', 'Residencial con garita', 'Calle abierta'] }),
      F('Amenidades del condominio', 'varias', { ops: AMENIDADES }),
      F('Cuota de mantenimiento mensual', 'numero'),
    ] },
    { titulo: 'La propiedad', campos: [
      F('Dormitorios', 'numero', { req: true, tercio: true }),
      F('Baños completos', 'numero', { req: true, tercio: true }),
      F('Medios baños', 'numero', { tercio: true }),
      F('Parqueos', 'numero', { req: true, tercio: true }),
      F('Metros cuadrados de construcción', 'numero', { req: true, tercio: true }),
      F('Metros cuadrados de terreno', 'numero', { req: true, tercio: true }),
      F('Niveles', 'numero', { req: true, medio: true }),
      F('Año de construcción o de la última remodelación', 'numero', { req: true, medio: true }),
      F('Estado de la propiedad', 'una', { req: true, ops: ['Lista para habitar', 'Necesita remodelación', 'En planos o preventa'] }),
      F('¿Se entrega amueblada?', 'una', { req: true, ops: ['Sí', 'No', 'Parcialmente'] }),
    ] },
    { titulo: 'Espacios', campos: [
      F('¿Qué ambientes tiene?', 'varias', { ops: AMBIENTES }),
      F('Vista', 'escala', { bajo: 'Ninguna', alto: 'Espectacular' }),
      F('Iluminación natural', 'escala', { bajo: 'Poca', alto: 'Mucha' }),
      F('Privacidad', 'escala', { bajo: 'Colinda con vecinos', alto: 'Totalmente privada' }),
      F('Si es renta: ¿se permiten mascotas?', 'una', { ops: ['Sí', 'No', 'Solo pequeñas', 'No aplica'] }),
      F('Accesibilidad', 'varias', { ops: ['Sin gradas en el área principal', 'Elevador', 'Dormitorio en primer nivel'] }),
      F('¿Qué es lo que más le gusta de vivir ahí?', 'parrafo', { ayuda: 'Lo usamos para describirla a los compradores correctos' }),
    ] },
    { titulo: 'Fotos y visitas', fotos: true, campos: [
      F('¿Qué días se puede visitar?', 'varias', { req: true, ops: ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'] }),
      F('¿En qué horario?', 'varias', { req: true, ops: ['Mañana', 'Tarde', 'Noche'] }),
      F('¿Quién abre la propiedad para las visitas?', 'una', { req: true, ops: ['Yo', 'Un familiar', 'Personal de servicio', 'Inquilino actual', 'Dejo llave con ustedes'] }),
      F('¿Solo acepta visitas de compradores precalificados?', 'una', { req: true, ops: ['Sí', 'No'] }),
      F('¿Qué documentos tiene disponibles?', 'varias', { ops: ['Escritura o certificación del Registro', 'Último recibo de IUSI', 'DPI del propietario', 'Poder del representante (si aplica)', 'Solvencia de cuota del condominio', 'Planos'] }),
    ] },
  ],
};

export const MAX_FOTOS = 30;
export const MIN_FOTOS_RECOMENDADAS = 15;
