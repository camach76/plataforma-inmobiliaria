/** Tipos y constantes compartidos del panel (sin código de servidor, se pueden usar en el navegador). */

export const ESTADOS_PROPIEDAD = ['Publicada', 'Pausada', 'Vendida', 'Rentada', 'Retirada'] as const;
export const ESTADOS_PROPIEDAD_TODOS = ['Esperando fotos', ...ESTADOS_PROPIEDAD] as const;
export const ESTADOS_COMPRADOR = ['Activo', 'En negociación', 'Compró / rentó', 'Inactivo'] as const;
export const PROPIEDAD_CERRADA = ['Vendida', 'Rentada', 'Retirada'];
export const COMPRADOR_ACTIVO = ['Activo', 'En negociación'];
export const COMISION = 0.05; // 5% según la propuesta

export type PanelPropiedad = {
  id: string;
  fecha: string;
  estado: string;
  estadoFecha: string | null;
  privado: boolean;
  visibilidad: 'abierta' | 'exclusiva';
  revisada: boolean; // el equipo ya la revisó (buzón "Nuevas propiedades")
  operacion: string;
  tipo: string;
  zona: string;
  condominio: string;
  moneda: 'Q' | 'US$';
  precio: number | null;
  precioQ: number | null;
  // Confidencial: solo se ve dentro del panel
  precioMinimo: number | null;
  direccion: string;
  servicio: string;
  condominioNota: string; // nombre del condominio o edificio (solo equipo)
  precioRenta: number | null;
  monedaRenta: 'Q' | 'US$';
  bancoHipoteca: string;
  abogado: string;
  fotosDespues: boolean;
  fotosProfesionales: boolean;
  estudioInmobo: string;
  avaluoUrl: string; // enlace temporal al archivo privado
  estudioUrl: string;
  correo: string;
  correoGoogle: string; // correo de la cuenta de Google del dueño (si enlazó una)
  propietario: string;
  telefono: string;
  tokenFotos: string;
  fotos: string[];
};

export type PanelComprador = {
  id: string;
  fecha: string;
  estado: string;
  estadoFecha: string | null;
  nombre: string;
  telefono: string;
  correo: string;
  operacion: string;
  busca: string;
  zonas: string[];
  plazo: string;
  pago: string;
  estiloVida: string;
  presupuestoMaxQ: number | null;
};

export type PanelSintonia = {
  compradorId: string;
  propiedadId: string;
  score: number;
  tipo: 'Sintonía' | 'Casi';
  explicacion: string;
};

export type FilaHistorial = {
  creado: string;
  tipo: 'propiedad' | 'comprador' | 'externa';
  ref_id: string;
  estado_anterior: string | null;
  estado_nuevo: string;
};

export const propiedadActiva = (p: { estado: string }) => !PROPIEDAD_CERRADA.includes(p.estado);
export const compradorActivo = (c: { estado: string }) => COMPRADOR_ACTIVO.includes(c.estado);

/** Propiedades que llegaron por /vender y el equipo aún no revisa (las de ejemplo no cuentan). */
export const propiedadNueva = (p: { id: string; revisada: boolean }) => !p.revisada && !p.id.startsWith('EJ');
