/** Configuración del Radar. Los límites salen de .env.local; no hay llaves aquí. */
export const MODELO_RADAR = 'claude-sonnet-5-5';
export const TIPO_HERRAMIENTA_BUSQUEDA = 'web_search_20250305';
export const SINTONIA_MINIMA_RADAR = 60; // solo se guardan coincidencias de 60 puntos o más
export const COSTO_POR_BUSQUEDA_USD = 0.01; // US$10 por cada 1,000 búsquedas (sin contar los tokens)
export const HORAS_ENTRE_BUSQUEDAS = 24;

const entero = (v: string | undefined, porDefecto: number) => {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : porDefecto;
};

export const maxBusquedasPorComprador = () => entero(process.env.RADAR_MAX_BUSQUEDAS_POR_COMPRADOR, 5);
export const maxCompradoresPorDia = () => entero(process.env.RADAR_MAX_COMPRADORES_POR_DIA, 40);

export const ESTADOS_EXTERNA = ['Nueva', 'Contactada', 'Operación compartida', 'Descartada', 'Ya no disponible'] as const;
