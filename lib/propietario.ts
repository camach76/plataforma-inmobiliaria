// Pasa lo que respondió el propietario a lo que se guarda (respuestas + columnas). Código puro, se prueba solo.
import { terrenoEnM2 } from '@/lib/campos';
import { K_VISIBILIDAD, MONEDAS, esOpcionExclusiva, incluyeRenta, incluyeVenta } from '@/lib/formularios';
import { type Respuestas, aQ, num } from '@/lib/sintonia/motor';
import type { RespuestasLimpias } from '@/lib/validacion';

export const SERVICIO_EXCLUSIVA = 'Servicio integral hasta el cierre';
const AMUEBLADA_A_VENTA: Record<string, string> = { Amueblada: 'Sí', 'Semi amueblada': 'Parcialmente', 'Sin amueblar': 'No' };

const texto = (x: unknown): string | null => (x == null || x === '' ? null : String(x));

export type FilaNueva = {
  respuestas: RespuestasLimpias;
  privado: boolean;
  visibilidad: 'abierta' | 'exclusiva';
  operacion: string;
  tipo: string;
  zona: string;
  condominio: string | null;
  moneda: string;
  precio: number | null;
  precio_q: number | null;
  precio_renta: number | null;
  moneda_renta: string | null;
  dormitorios: number | null;
  banos: number | null;
  parqueos: number | null;
  m2_construccion: number | null;
  m2_terreno: number | null;
  fotos_despues: boolean;
  fotos_profesionales: boolean;
  propietario_nombre: string;
  propietario_telefono: string;
  propietario_correo: string;
};

/**
 * - Venta, renta o las dos: `precio` es el de venta si hay venta; si solo se renta, es la renta mensual.
 * - El terreno siempre se guarda también en m² (1 vara² = 0.6987 m²).
 * - Las exclusivas quedan privadas: no salen en el catálogo ni en nada público.
 */
export function prepararPropiedad(rl: RespuestasLimpias, tc: number): FilaNueva {
  const respuestas: RespuestasLimpias = { ...rl };
  const r = rl as Respuestas;

  const m2t = terrenoEnM2(num(r, 'Terreno'), rl['Unidad del terreno']);
  if (m2t != null) respuestas['Metros cuadrados de terreno'] = m2t;

  const exclusiva = esOpcionExclusiva(rl[K_VISIBILIDAD]);
  const venta = incluyeVenta(rl);
  const renta = incluyeRenta(rl);

  // Exclusiva: el servicio es siempre el integral
  if (exclusiva) respuestas['¿Qué tipo de servicio le interesa?'] = SERVICIO_EXCLUSIVA;
  // Si se renta, la respuesta de "¿Se renta amueblada?" también vale para "¿Se entrega amueblada?"
  const amuRenta = AMUEBLADA_A_VENTA[String(rl['¿Se renta amueblada?'])];
  if (renta && amuRenta) respuestas['¿Se entrega amueblada?'] = amuRenta;
  const monedaVenta = String(rl['Moneda'] ?? MONEDAS[0]);
  const monedaRenta = String(rl['Moneda de la renta'] ?? MONEDAS[0]);
  const precioVenta = venta ? num(r, 'Precio que espera') : null;
  const rentaMensual = renta ? num(r, 'Renta mensual') : null;
  const precio = venta ? precioVenta : rentaMensual;
  const moneda = venta ? monedaVenta : monedaRenta;

  return {
    respuestas,
    privado: exclusiva,
    visibilidad: exclusiva ? 'exclusiva' : 'abierta',
    operacion: String(rl['¿Quiere vender o rentar?']),
    tipo: String(rl['Tipo de propiedad']),
    zona: String(rl['Zona o municipio']),
    condominio: texto(rl['Nombre del condominio o edificio']), // confidencial: solo el panel lo lee
    moneda,
    precio,
    precio_q: aQ(precio, moneda, tc),
    precio_renta: rentaMensual,
    moneda_renta: renta ? monedaRenta : null,
    dormitorios: num(r, 'Dormitorios'),
    banos: num(r, 'Baños completos'),
    parqueos: num(r, 'Parqueos'),
    m2_construccion: num(r, 'Metros cuadrados de construcción'),
    m2_terreno: m2t,
    fotos_despues: rl['Las fotos las subiré después'] === 'Sí',
    fotos_profesionales: exclusiva || (rl['Quiero que INMOBO tome fotos profesionales'] === 'Sí' || rl['Quiero que ATRIO tome fotos profesionales'] === 'Sí'),
    propietario_nombre: String(rl['Nombre completo']),
    propietario_telefono: String(rl['Número de WhatsApp']),
    propietario_correo: String(rl['Correo electrónico']),
  };
}
