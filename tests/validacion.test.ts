import { describe, expect, it } from 'vitest';
import { FORM_COMPRADOR, FORM_PROPIETARIO } from '../lib/formularios';
import { validarRespuestas } from '../lib/validacion';

const buenoComprador = () => {
  const r: Record<string, unknown> = {
    'Nombre completo': 'Lucía Herrera', 'Número de WhatsApp': '502 5555 1234', 'Correo electrónico': 'lucia@correo.com',
    '¿Cómo prefiere que lo contactemos?': ['WhatsApp'], '¿En qué horario prefiere que lo contactemos?': 'Cualquier horario',
    '¿Busca para usted o en nombre de alguien más?': 'Para mí / mi familia',
    '¿Busca comprar o rentar?': 'Comprar', '¿Qué tipo de propiedad busca?': ['Casa'], '¿Para qué la usaría?': 'Vivienda principal',
    'Moneda de su presupuesto': 'Quetzales (Q)', 'Presupuesto mínimo': 1000000, 'Presupuesto máximo': 2000000,
    '¿Para cuándo necesita mudarse o cerrar el trato?': 'Sin prisa, si aparece la correcta',
    '¿En qué zonas o municipios sí buscaría?': ['Zona 10'], '¿Qué tipo de ubicación busca?': 'Me es indiferente',
    'Dormitorios (mínimo)': 3, 'Baños completos (mínimo)': 2, 'Parqueos (mínimo)': 2,
    '¿En qué estado aceptaría la propiedad?': ['Lista para habitar'],
    '¿Cómo pagaría la propiedad?': 'Contado', '¿Necesita vender otra propiedad antes de comprar?': 'No',
  };
  for (const f of FORM_COMPRADOR.pasos[4].campos[0].filas!) r[`¿Qué tan importante es cada ambiente? [${f}]`] = 'No me importa';
  return r;
};

describe('validación de formularios', () => {
  it('acepta un comprador completo y guarda casillas como texto separado por ", "', () => {
    const r = validarRespuestas(FORM_COMPRADOR, buenoComprador());
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.respuestas['Número de WhatsApp']).toBe('50255551234');
      expect(r.respuestas['¿Qué tipo de propiedad busca?']).toBe('Casa');
    }
  });
  it('rechaza teléfono corto, correo malo y llaves desconocidas', () => {
    expect(validarRespuestas(FORM_COMPRADOR, { ...buenoComprador(), 'Número de WhatsApp': '1234567' }).ok).toBe(false);
    expect(validarRespuestas(FORM_COMPRADOR, { ...buenoComprador(), 'Correo electrónico': 'no-es-correo' }).ok).toBe(false);
    expect(validarRespuestas(FORM_COMPRADOR, { ...buenoComprador(), hack: 'x' }).ok).toBe(false);
  });
  it('rechaza opciones inventadas, textos enormes y faltantes', () => {
    expect(validarRespuestas(FORM_COMPRADOR, { ...buenoComprador(), '¿Busca comprar o rentar?': 'Robar' }).ok).toBe(false);
    expect(validarRespuestas(FORM_COMPRADOR, { ...buenoComprador(), 'Nombre completo': 'x'.repeat(500) }).ok).toBe(false);
    const sinNombre = buenoComprador(); delete sinNombre['Nombre completo'];
    expect(validarRespuestas(FORM_COMPRADOR, sinNombre).ok).toBe(false);
    expect(validarRespuestas(FORM_PROPIETARIO, {}).ok).toBe(false);
    expect(validarRespuestas(FORM_PROPIETARIO, null).ok).toBe(false);
  });
});
