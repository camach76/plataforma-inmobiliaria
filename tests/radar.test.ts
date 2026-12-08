import { describe, expect, it } from 'vitest';
import casos from '../referencia/casos-de-prueba.json';
import { evaluar, type Respuestas } from '../lib/sintonia';
import { dominioPermitido, extraerJson, normalizarDatos, telefonoDeContacto, validarAnuncios } from '../lib/radar/anuncios';
import { describirComprador } from '../lib/radar/perfil';

const bueno = {
  url: 'https://www.encuentra24.com/guatemala-es/bienes-raices-venta-de-propiedades-casas/casa-zona-16/123456',
  fuente: 'Encuentra24', titulo: 'Casa en Zona 16', contacto: 'Ana 5555 1234', resumen: 'Casa de 4 dormitorios.',
  datos: { 'Tipo de propiedad': 'Casa', 'Zona o municipio': 'Zona 16', Moneda: 'US$', 'Precio que espera': '$650,000', Dormitorios: '4', '¿Quiere vender o rentar?': 'Venta' },
};

describe('Radar: validación de anuncios', () => {
  it('normaliza datos y omite lo que no encaja (nunca inventa)', () => {
    const d = normalizarDatos({ ...bueno.datos, Seguridad: 'Muy segura', 'Nombre completo': 'Pepe', 'Dirección exacta': 'x', 'Precio mínimo que aceptaría': 1, Inventado: 5, '¿Qué ambientes tiene?': 'Jardín, Piscina, Helipuerto' });
    expect(d).toEqual({
      'Tipo de propiedad': 'Casa', 'Zona o municipio': 'Zona 16', Moneda: 'Dólares (US$)', 'Precio que espera': 650000, Dormitorios: 4,
      '¿Quiere vender o rentar?': 'Vender', '¿Qué ambientes tiene?': 'Jardín, Piscina',
    });
  });
  it('acepta anuncios buenos y descarta los malos', () => {
    const { validos, descartados } = validarAnuncios([
      bueno,
      { ...bueno, url: 'no es url' },
      { ...bueno, url: 'https://otro-sitio.com/casa/1' },
      { ...bueno, url: 'https://encuentra24.com/otra/9', datos: { 'Tipo de propiedad': 'Casa' } }, // datos insuficientes
      { ...bueno }, // repetido
      'basura',
    ], ['encuentra24.com']);
    expect(validos).toHaveLength(1);
    expect(validos[0].contacto).toBe('Ana 5555 1234');
    expect(descartados).toBe(5);
  });
  it('dominios: acepta subdominios, rechaza parecidos', () => {
    expect(dominioPermitido('https://www.encuentra24.com/x', ['encuentra24.com'])).toBe(true);
    expect(dominioPermitido('https://encuentra24.com.malo.com/x', ['encuentra24.com'])).toBe(false);
  });
  it('extrae el JSON del texto final de Claude', () => {
    expect(extraerJson('Aquí está:\n```json\n[{"a":1}]\n```')).toEqual([{ a: 1 }]);
    expect(extraerJson('[]')).toEqual([]);
    expect(extraerJson('no hay json')).toBeNull();
  });
  it('teléfono del contacto publicado', () => {
    expect(telefonoDeContacto('Ana 5555 1234')).toBe('50255551234');
    expect(telefonoDeContacto('+502 5555-1234')).toBe('50255551234');
    expect(telefonoDeContacto('Escribir por mensaje')).toBeNull();
  });
});

describe('Radar: perfil y Sintonía con el mismo motor', () => {
  it('describe al comprador en lenguaje natural', () => {
    const t = describirComprador(casos.compradores[0] as Respuestas);
    expect(t).toContain('compra');
    expect(t).toContain('Zona 16');
    expect(t).toContain('US$ 650,000');
    expect(t).toContain('Indispensables');
    expect(t).not.toMatch(/WhatsApp|Andrea/);
  });
  it('un anuncio externo se evalúa igual que una propiedad propia', () => {
    const d = normalizarDatos({ 'Tipo de propiedad': 'Casa en condominio', 'Zona o municipio': 'Zona 16', Moneda: 'US$', 'Precio que espera': 600000, Dormitorios: 4, Parqueos: 3, Seguridad: 'Condominio cerrado con garita', '¿Quiere vender o rentar?': 'Vender', '¿Qué ambientes tiene?': 'Estudio / oficina en casa, Cuarto de servicio, Jardín, Terraza' });
    const r = evaluar(casos.compradores[0] as Respuestas, d as Respuestas, 7.7);
    expect(r).not.toBeNull();
    expect(r!.score).toBeGreaterThanOrEqual(60);
  });
});
