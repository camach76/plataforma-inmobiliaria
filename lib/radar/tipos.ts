/** Tipos del Radar para el panel (sin código de servidor). */
export type PanelExterna = {
  id: string;
  creado: string;
  ultimaVista: string;
  fuente: string;
  url: string;
  urlReal: boolean;
  titulo: string;
  contacto: string | null;
  telefono: string | null;
  resumen: string | null;
  estado: string;
  precio: number | null;
  moneda: 'Q' | 'US$';
  zona: string;
};

export type PanelSintoniaExt = { compradorId: string; externaId: string; score: number; tipo: 'Sintonía' | 'Casi'; explicacion: string };

export type PanelCorrida = {
  id: number; creado: string; compradorId: string | null; origen: string; estado: string;
  busquedas: number; encontrados: number; enSintonia: number; error: string | null;
};

export type PanelFuente = { id: number; nombre: string; dominio: string; activo: boolean; notas: string | null };

export type UsoRadar = {
  busquedasMes: number; costoEstimadoUsd: number; corridasMes: number; mesNombre: string;
  limiteBusquedasPorComprador: number; limiteCompradoresPorDia: number; compradoresHoy: number;
};

export type DatosRadar = {
  externas: PanelExterna[]; sintonias: PanelSintoniaExt[]; corridas: PanelCorrida[]; fuentes: PanelFuente[]; uso: UsoRadar;
};

export const mensajeContactoExterna = (e: Pick<PanelExterna, 'titulo' | 'url' | 'urlReal'>) =>
  `Hola, vi su anuncio "${e.titulo}"${e.urlReal ? ` (${e.url})` : ''} y tengo un comprador interesado. ¿Le parece si hacemos una operación compartida?`;
