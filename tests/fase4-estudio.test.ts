import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { leerAnunciosWeb } from '@/lib/estudio/anuncios';
import {
  NOTA_POCOS, aM2, calcularResultados, convertirMonto, diasPublicada, dentroDeM2, estadoTrasCalcular, limpiarComparables, medianaDe,
  monedaDeTexto, normalizarComparable, percentil, posicionTexto, promedio,
} from '@/lib/estudio/calculo';
import type { Comparable } from '@/lib/estudio/tipos';
import { puntosDeMapa, ubicarZona } from '@/lib/estudio/zonas';

const leer = (r: string) => readFileSync(r, 'utf8');
const TC = 7.7;
const AHORA = Date.UTC(2026, 11, 14);

const comp = (precioM2: number, extra: Partial<Comparable> = {}): Comparable => ({
  origen: 'web', portal: 'Encuentra24', url: `https://x.com/${precioM2}-${Math.random()}`, tipo: 'Apartamento', zona: 'Zona 14',
  m2: 100, dormitorios: 2, precio: precioM2 * 100, precioM2, dias: null, ...extra,
});

describe('Estadística', () => {
  it('promedio y mediana (impar y par)', () => {
    expect(promedio([1, 2, 3, 4])).toBe(2.5);
    expect(promedio([])).toBeNull();
    expect(medianaDe([5, 1, 3])).toBe(3);
    expect(medianaDe([1, 2, 3, 4])).toBe(2.5);
    expect(medianaDe([])).toBeNull();
  });
  it('percentiles con interpolación', () => {
    const v = [10, 20, 30, 40, 50];
    expect(percentil(v, 0)).toBe(10);
    expect(percentil(v, 25)).toBe(20);
    expect(percentil(v, 50)).toBe(30);
    expect(percentil(v, 75)).toBe(40);
    expect(percentil(v, 100)).toBe(50);
    expect(percentil([1, 2, 3, 4], 25)).toBeCloseTo(1.75);
    expect(percentil([7], 75)).toBe(7);
    expect(percentil([], 50)).toBeNull();
  });
});

describe('Conversión de moneda y varas²', () => {
  it('quetzales ↔ dólares con el tipo de cambio', () => {
    expect(convertirMonto(100, 'US$', 'Q', TC)).toBeCloseTo(770);
    expect(convertirMonto(770, 'Q', 'US$', TC)).toBeCloseTo(100);
    expect(convertirMonto(50, 'Q', 'Q', TC)).toBe(50);
  });
  it('varas² a m² (1 vara² = 0.6987 m²)', () => {
    expect(aM2(100, 'varas²')).toBeCloseTo(69.87, 2);
    expect(aM2(100, 'm²')).toBe(100);
    expect(aM2(100, undefined)).toBe(100);
  });
  it('entiende las monedas escritas de varias formas', () => {
    expect(monedaDeTexto('US$')).toBe('US$');
    expect(monedaDeTexto('Dólares (US$)')).toBe('US$');
    expect(monedaDeTexto('Q')).toBe('Q');
    expect(monedaDeTexto('Quetzales (Q)')).toBe('Q');
    expect(monedaDeTexto('euros')).toBeNull();
  });
  it('normaliza un anuncio en quetzales a dólares y en varas² a m²', () => {
    const c = normalizarComparable({ origen: 'web', portal: 'X', tipo: 'Casa', zona: 'Zona 15', m2: 200, precio: 3_080_000, moneda: 'Q' }, 'US$', TC, AHORA)!;
    expect(c.precio).toBe(400000);
    expect(c.precioM2).toBe(2000);
    const v = normalizarComparable({ origen: 'web', portal: 'X', tipo: 'Terreno', zona: 'Z', m2: 1000, unidadM2: 'varas²', precio: 69870, moneda: 'US$' }, 'US$', TC, AHORA)!;
    expect(v.m2).toBeCloseTo(698.7, 1);
    expect(v.precioM2).toBeCloseTo(100, 0);
  });
  it('descarta sin precio, sin m² o con moneda rara', () => {
    const base = { origen: 'web' as const, portal: 'X', tipo: 'Casa', zona: 'Z', m2: 100, precio: 100000, moneda: 'US$' };
    expect(normalizarComparable({ ...base, precio: null }, 'US$', TC, AHORA)).toBeNull();
    expect(normalizarComparable({ ...base, precio: 0 }, 'US$', TC, AHORA)).toBeNull();
    expect(normalizarComparable({ ...base, m2: undefined }, 'US$', TC, AHORA)).toBeNull();
    expect(normalizarComparable({ ...base, m2: 0 }, 'US$', TC, AHORA)).toBeNull();
    expect(normalizarComparable({ ...base, moneda: 'EUR' }, 'US$', TC, AHORA)).toBeNull();
    expect(normalizarComparable(base, 'US$', TC, AHORA)).not.toBeNull();
  });
  it('días publicada: solo con fecha válida', () => {
    expect(diasPublicada('2026-12-04', AHORA)).toBe(10);
    expect(diasPublicada(null, AHORA)).toBeNull();
    expect(diasPublicada('no es fecha', AHORA)).toBeNull();
    expect(diasPublicada('2027-01-01', AHORA)).toBeNull(); // futura
  });
  it('rango de m²', () => {
    expect(dentroDeM2(130, 100, 0.3)).toBe(true);
    expect(dentroDeM2(131, 100, 0.3)).toBe(false);
    expect(dentroDeM2(69, 100, 0.3)).toBe(false);
    expect(dentroDeM2(500, null, 0.3)).toBe(true);
  });
});

describe('Resultados del estudio', () => {
  const lista = [comp(1000, { dias: 10 }), comp(1200, { dias: 30 }), comp(1400), comp(1600, { dias: 20 }), comp(2000)];
  const sujeto = { m2c: 100, precio: 150000, moneda: 'US$' as const };

  it('promedio, mediana, percentiles y precio sugerido', () => {
    const r = calcularResultados({ sujeto, comparables: lista, modo: 'venta', tipoCambio: TC });
    expect(r.usados).toBe(5);
    expect(r.promedioM2).toBeCloseTo(1440);
    expect(r.medianaM2).toBe(1400);
    expect(r.p25M2).toBe(1200);
    expect(r.p75M2).toBe(1600);
    expect(r.sugerido).toEqual({ minimo: 120000, recomendado: 140000, maximo: 160000 });
    expect(r.pocos).toBe(false);
    expect(r.nota).toBe('');
  });
  it('posición del precio actual frente al recomendado', () => {
    const arriba = calcularResultados({ sujeto, comparables: lista, modo: 'venta', tipoCambio: TC });
    expect(arriba.posicionPct).toBeCloseTo(7.142857, 4); // 150k vs 140k
    expect(arriba.posicionTexto).toBe('7.1% por encima del mercado');
    const abajo = calcularResultados({ sujeto: { ...sujeto, precio: 112000 }, comparables: lista, modo: 'venta', tipoCambio: TC });
    expect(abajo.posicionTexto).toBe('20% por debajo del mercado');
    const igual = calcularResultados({ sujeto: { ...sujeto, precio: 140500 }, comparables: lista, modo: 'venta', tipoCambio: TC });
    expect(igual.posicionTexto).toBe('Su precio está alineado con el mercado');
    expect(posicionTexto(null)).toBe('No disponible');
    expect(calcularResultados({ sujeto: { ...sujeto, precio: null }, comparables: lista, modo: 'venta', tipoCambio: TC }).posicionPct).toBeNull();
  });
  it('días promedio solo con los que tienen fecha; si no hay, "No disponible"', () => {
    const r = calcularResultados({ sujeto, comparables: lista, modo: 'venta', tipoCambio: TC });
    expect(r.diasPromedio).toBe(20); // (10+30+20)/3
    expect(r.diasTexto).toBe('20 días');
    const sin = calcularResultados({ sujeto, comparables: lista.map((c) => ({ ...c, dias: null })), modo: 'venta', tipoCambio: TC });
    expect(sin.diasPromedio).toBeNull();
    expect(sin.diasTexto).toBe('No disponible');
  });
  it('los comparables que el equipo quitó no cuentan', () => {
    const r = calcularResultados({ sujeto, comparables: [...lista.slice(0, 4), { ...lista[4], excluido: true }], modo: 'venta', tipoCambio: TC });
    expect(r.usados).toBe(4);
    expect(r.medianaM2).toBe(1300);
  });
  it('con menos de 3 comparables: sin precio sugerido, nota y revisión; nada inventado', () => {
    const r = calcularResultados({ sujeto, comparables: lista.slice(0, 2), modo: 'venta', tipoCambio: TC });
    expect(r.pocos).toBe(true);
    expect(r.nota).toBe(NOTA_POCOS);
    expect(r.nota).toBe('Pocos comparables, revisar a mano');
    expect(r.sugerido).toBeNull();
    expect(r.medianaM2).toBeNull();
    expect(r.promedioM2).toBeNull();
    expect(r.posicionPct).toBeNull();
    expect(estadoTrasCalcular(r, false)).toBe('revision');
    const cero = calcularResultados({ sujeto, comparables: [], modo: 'venta', tipoCambio: TC });
    expect(cero.sugerido).toBeNull();
    expect(cero.diasTexto).toBe('No disponible');
  });
  it('abierta con datos: lista; exclusiva: siempre revisión (no se manda sola)', () => {
    const r = calcularResultados({ sujeto, comparables: lista, modo: 'venta', tipoCambio: TC });
    expect(estadoTrasCalcular(r, false)).toBe('listo');
    expect(estadoTrasCalcular(r, true)).toBe('revision');
  });
  it('sin m² de construcción no hay precio sugerido', () => {
    expect(calcularResultados({ sujeto: { ...sujeto, m2c: null }, comparables: lista, modo: 'venta', tipoCambio: TC }).sugerido).toBeNull();
  });
  it('renta: redondea a 10 y respeta la renta recomendada de lib/inversion', () => {
    const rentas = [comp(10), comp(12), comp(14), comp(16), comp(18)];
    const r = calcularResultados({ sujeto: { m2c: 120, precio: 1800, moneda: 'US$' }, comparables: rentas, modo: 'renta', tipoCambio: TC, renta: { rentaRecomendadaM2: 14.5, veredicto: 'ok' } });
    expect(r.sugerido?.recomendado).toBe(1680);
    expect(r.rentaRecomendadaM2).toBe(14.5);
  });
});

describe('Limpieza de comparables', () => {
  it('quita repetidos y precios por m² absurdos', () => {
    const a = comp(1500, { url: 'https://p.com/1' });
    const limpios = limpiarComparables([a, { ...a }, comp(5, { url: 'https://p.com/2' }), comp(1_000_000, { url: 'https://p.com/3' }), comp(900, { url: 'https://p.com/4' })], 'venta', 'US$', TC);
    expect(limpios.map((c) => c.precioM2)).toEqual([1500, 900]);
  });
});

describe('Anuncios de portales', () => {
  const ok = { url: 'https://www.encuentra24.com/a1', fuente: 'Encuentra24', tipo: 'Apartamento', zona: 'Zona 14', precio: '350,000', moneda: 'US$', m2: 120, dormitorios: 2, fecha_publicacion: '2026-11-20' };
  it('lee los válidos y descarta sin precio, sin m², repetidos o de otro portal', () => {
    const r = leerAnunciosWeb([ok, { ...ok, url: 'https://www.encuentra24.com/a2', precio: undefined }, { ...ok, url: 'https://www.encuentra24.com/a3', m2: null },
      { ...ok }, { ...ok, url: 'https://otro-sitio.com/a4' }, 'basura', { ...ok, url: 'no-es-url' }], ['encuentra24.com'], 'Apartamento', 'Zona 14');
    expect(r).toHaveLength(1);
    expect(r[0].precio).toBe(350000);
    expect(r[0].fechaPublicacion).toBe('2026-11-20');
  });
});

describe('Mapa por zona', () => {
  it('ubica zonas conocidas y no inventa las demás', () => {
    expect(ubicarZona('Zona 14')).not.toBeNull();
    expect(ubicarZona('zona 10')).not.toBeNull();
    expect(ubicarZona('Carretera a El Salvador')).not.toBeNull();
    expect(ubicarZona('Colonia Imaginaria')).toBeNull();
    expect(ubicarZona('')).toBeNull();
  });
  it('con menos de 2 zonas conocidas no hay mapa (la página se omite)', () => {
    expect(puntosDeMapa([{ zona: 'Zona 14' }, { zona: 'Zona 14' }], 500, 300)).toEqual([]);
    expect(puntosDeMapa([{ zona: 'Zona 14' }, { zona: 'Lugar raro' }], 500, 300)).toEqual([]);
  });
  it('puntos dentro del cuadro, con la propiedad marcada y las referencias contadas', () => {
    const p = puntosDeMapa([{ zona: 'Zona 14', esSujeto: true }, { zona: 'Zona 15' }, { zona: 'Zona 15' }, { zona: 'Zona 10' }], 500, 300);
    expect(p).toHaveLength(3);
    for (const x of p) { expect(x.x).toBeGreaterThanOrEqual(0); expect(x.x).toBeLessThanOrEqual(500); expect(x.y).toBeGreaterThanOrEqual(0); expect(x.y).toBeLessThanOrEqual(300); }
    expect(p.find((x) => x.zona === 'Zona 14')?.esSujeto).toBe(true);
    expect(p.find((x) => x.zona === 'Zona 15')?.cantidad).toBe(2);
  });
});

describe('Privacidad y flujo', () => {
  it('nunca se leen ni se imprimen la dirección exacta ni el edificio', () => {
    for (const ruta of ['lib/estudio/comparables.ts', 'lib/estudio/motor.ts', 'lib/estudio/pdf.tsx', 'lib/estudio/acciones.ts', 'app/panel/estudios/nuevo/page.tsx']) {
      const s = leer(ruta);
      expect(s, ruta).not.toMatch(/select\([^)]*condominio/);
      expect(s, ruta).not.toContain('Dirección exacta');
      expect(s, ruta).not.toContain('Nombre del condominio');
    }
  });
  it('al registrar una propiedad se crea el estudio en segundo plano', () => {
    expect(leer('lib/acciones.ts')).toContain('after(() => iniciarEstudioAutomatico(propiedadId))');
  });
  it('sin llave de Resend no falla: queda listo; la exclusiva no se manda sola', () => {
    const m = leer('lib/estudio/motor.ts');
    expect(m).toContain("estado === 'listo' && f.creado_por === 'auto'");
    expect(m).toContain('correoConfigurado()');
    expect(leer('lib/estudio/calculo.ts')).toContain('pocos || exclusiva');
  });
  it('solo el equipo usa las acciones del panel; el dueño descarga solo el suyo y ya listo', () => {
    expect(leer('lib/estudio/acciones.ts')).toContain('requerirEquipoAccion');
    expect(leer('app/panel/estudios/[id]/pdf/route.ts')).toContain('miembroActual()');
    const d = leer('app/mi-cuenta/estudio/[id]/route.ts');
    expect(d).toContain(".eq('propietario_id', yo.id)");
    expect(d).toContain("['listo', 'enviado']");
  });
  it('máximo de búsquedas por estudio sale de ESTUDIO_MAX_BUSQUEDAS (3 por defecto)', () => {
    expect(leer('lib/estudio/comparables.ts')).toContain('ESTUDIO_MAX_BUSQUEDAS');
    expect(leer('.env.example')).toContain('ESTUDIO_MAX_BUSQUEDAS=3');
    expect(leer('.env.example')).toContain('RESEND_API_KEY');
    expect(leer('.env.example')).toContain('CORREO_REMITENTE');
  });
});

describe('Orden del SQL (tablas y columnas, luego funciones, luego policies)', () => {
  for (const archivo of ['supabase/migrations/fase3_cuentas.sql', 'supabase/migrations/fase4_estudios.sql']) {
    it(archivo, () => {
      const s = leer(archivo);
      const ultimo = (re: RegExp) => { let u = -1; for (const m of s.matchAll(re)) u = m.index!; return u; };
      const primero = (re: RegExp) => s.search(re);
      const ultimaEstructura = Math.max(ultimo(/create table if not exists/gi), ultimo(/add column if not exists/gi));
      expect(primero(/create or replace function/i)).toBeGreaterThan(ultimaEstructura);
      expect(primero(/create policy/i)).toBeGreaterThan(ultimo(/create or replace function/gi));
    });
  }
  it('fase 4: tabla, bucket privado, dueño solo lee y el equipo gestiona', () => {
    const s = leer('supabase/migrations/fase4_estudios.sql');
    expect(s).toContain('create table if not exists estudios_mercado');
    expect(s).toMatch(/'estudios', 'estudios', false/);
    expect(s).toContain('enable row level security');
    expect(s).toMatch(/for all to authenticated\s+using \(es_equipo\(\)\)/);
    expect(s).toMatch(/for select to authenticated\s+using \(.*es_dueno_de\(propiedad_id\)/);
    expect(s).not.toMatch(/to anon/);
  });
});
