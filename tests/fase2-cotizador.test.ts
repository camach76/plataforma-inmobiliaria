import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { cotizarEnMoneda, dineroEn, montosVisibles } from '../lib/cotizacion-moneda';
import { cotizarCuotas } from '../lib/cuotas';
import {
  ajustarBusqueda, cuotaAproximada, leerBusquedaCuota, masCercanasArriba, precioMaximoDesdeCuota, quePropiedadesAlcanzan, tasaPromedio,
} from '../lib/cuota-maxima';
import { ajustar, estadoInicial, financiamientoDe } from '../lib/cotizador-estado';
import type { OpcionFin } from '../lib/financiamiento-reglas';
import { esPublicable } from '../lib/propiedades-publica';
import { esquemaPrecalificacion, normalizarNit } from '../lib/precalificacion';
import { filasAnuales, filasMensuales } from '../lib/tabla-pagos';

const base = { precio: 600000, enganchePct: 20, tasaAnual: 8, anios: 20, inicio: '2027-01-01' };
const opc = (o: Partial<OpcionFin>): OpcionFin => ({
  id: 1, entidad: 'Banco A', producto: 'Vivienda', tasaQ: 9, tasaUsd: 7, tipoCuota: 'fija', plazoMaxAnios: 25, enganchePct: 20,
  incluyeSeguros: false, aplicaA: ['vivienda'], nota: null, fuenteUrl: null, verificado: '2026-12-08', ...o,
});

describe('Fase 2 · amortización', () => {
  for (const tipoCuota of ['fija', 'decreciente'] as const) {
    it(`cuota ${tipoCuota}: los abonos a capital suman lo financiado y el saldo final es 0`, () => {
      const c = cotizarCuotas({ ...base, tipoCuota });
      const suma = c.tabla.reduce((s, f) => s + f.capital, 0);
      expect(suma).toBeCloseTo(c.financiado, 4);
      expect(c.tabla[c.tabla.length - 1].saldo).toBeCloseTo(0, 6);
      expect(c.financiado).toBeCloseTo(480000, 6);
    });
    it(`cuota ${tipoCuota}: la tabla mes a mes empieza con el saldo inicial (precio − enganche)`, () => {
      const c = cotizarCuotas({ ...base, tipoCuota });
      const filas = filasMensuales(c);
      expect(filas[0]).toMatchObject({ numero: null, cuota: null, capital: null, interes: null, saldo: 480000 });
      expect(filas).toHaveLength(c.meses + 1);
      expect(filas[1].numero).toBe(1);
    });
    it(`cuota ${tipoCuota}: el resumen por año suma lo mismo y trae el saldo al final de cada año`, () => {
      const c = cotizarCuotas({ ...base, tipoCuota });
      const anios = filasAnuales(c);
      expect(anios.reduce((s, a) => s + a.capital, 0)).toBeCloseTo(c.financiado, 4);
      expect(anios.reduce((s, a) => s + a.cuota, 0)).toBeCloseTo(c.tabla.reduce((s, f) => s + f.cuota, 0), 4);
      expect(anios[anios.length - 1].saldo).toBeCloseTo(0, 6);
      // el saldo de fin de año es el de diciembre
      const dic = c.tabla.find((f) => f.mes === '2027-12-01')!;
      expect(anios[0].saldo).toBeCloseTo(dic.saldo, 6);
    });
  }
});

describe('Fase 2 · moneda del crédito', () => {
  it('una cotización en US$ nunca muestra montos en Q (aunque la propiedad esté en quetzales)', () => {
    const r = cotizarEnMoneda({ ...base, precio: 4_500_000, monedaPrecio: 'Q', moneda: 'US$', tc: 7.5, tipoCuota: 'fija', tasaAnual: 7 });
    expect(r.precioConvertido).toBeCloseTo(600000, 6); // convertido con el tipo de cambio
    const montos = montosVisibles(r.cotizacion, 'US$');
    expect(montos.length).toBeGreaterThan(100);
    expect(montos.every((m) => m.startsWith('US$ '))).toBe(true);
    expect(montos.some((m) => /(^|\s)Q\s?\d/.test(m))).toBe(false);
  });
  it('el monto financiado sale del precio convertido, no del precio original', () => {
    const r = cotizarEnMoneda({ ...base, precio: 4_500_000, monedaPrecio: 'Q', moneda: 'US$', tc: 7.5, tipoCuota: 'fija' });
    expect(r.cotizacion.financiado).toBeCloseTo(480000, 6); // 80 % de US$600,000, no de Q4,500,000
  });
  it('en quetzales, una propiedad en dólares se convierte al revés', () => {
    const r = cotizarEnMoneda({ ...base, precio: 600000, monedaPrecio: 'US$', moneda: 'Q', tc: 7.5, tipoCuota: 'fija' });
    expect(r.precioConvertido).toBeCloseTo(4_500_000, 6);
    expect(montosVisibles(r.cotizacion, 'Q').every((m) => m.startsWith('Q '))).toBe(true);
  });
  it('dineroEn pone la moneda y las comas', () => {
    expect(dineroEn('US$', 1234567.891, 2)).toBe('US$ 1,234,567.89');
    expect(dineroEn('Q', 1500)).toBe('Q 1,500');
  });
});

describe('Fase 2 · enganche y plazo', () => {
  const opciones = [opc({ enganchePct: 5 }), opc({ id: 2, enganchePct: 20 })];
  it('el enganche mínimo es 15 % aunque el banco acepte menos', () => {
    expect(financiamientoDe({ ...estadoInicial(opciones, '2027-01', 'US$'), fin: 'b1' }, opciones).minEnganchePct).toBe(15);
    expect(financiamientoDe({ ...estadoInicial(opciones, '2027-01', 'US$'), fin: 'b2' }, opciones).minEnganchePct).toBe(20);
  });
  it('si escriben menos de 15, se ajusta a 15; si pasan de 90, a 90; y el plazo queda entre 1 y 30', () => {
    const e0 = { ...estadoInicial(opciones, '2027-01', 'US$'), fin: 'b1' };
    expect(ajustar({ ...e0, enganchePct: 5 }, opciones).enganchePct).toBe(15);
    expect(ajustar({ ...e0, enganchePct: 95 }, opciones).enganchePct).toBe(90);
    expect(ajustar({ ...e0, anios: 0 }, opciones).anios).toBe(1);
    expect(ajustar({ ...e0, anios: 40 }, opciones).anios).toBe(25); // tope del banco
    const privado = { ...e0, fin: 'privado', enganchePct: 2, anios: 45 };
    expect(ajustar(privado, opciones)).toMatchObject({ enganchePct: 15, anios: 30 });
  });
});

describe('Fase 2 · búsqueda por cuota', () => {
  const e = { tasaAnual: 8, anios: 25, enganchePct: 15, tipoCuota: 'fija' as const };
  it('el precio máximo y la cuota son inversos', () => {
    const max = precioMaximoDesdeCuota(5000, e);
    expect(cuotaAproximada(max, e)).toBeCloseTo(5000, 6);
  });
  it('coincide con la cuota real del cotizador (cuota fija)', () => {
    const max = precioMaximoDesdeCuota(5000, e);
    const c = cotizarCuotas({ precio: max, enganchePct: 15, tasaAnual: 8, anios: 25, inicio: '2027-01-01', tipoCuota: 'fija' });
    expect(c.primeraCuota).toBeCloseTo(5000, 2);
  });
  it('más plazo o más enganche permiten un precio mayor', () => {
    expect(precioMaximoDesdeCuota(5000, { ...e, anios: 30 })).toBeGreaterThan(precioMaximoDesdeCuota(5000, e));
    expect(precioMaximoDesdeCuota(5000, { ...e, enganchePct: 30 })).toBeGreaterThan(precioMaximoDesdeCuota(5000, e));
    expect(precioMaximoDesdeCuota(0, e)).toBe(0);
  });
  it('con tasa 0 es cuota × meses ÷ (1 − enganche)', () => {
    expect(precioMaximoDesdeCuota(1000, { tasaAnual: 0, anios: 10, enganchePct: 20, tipoCuota: 'fija' })).toBeCloseTo((1000 * 120) / 0.8, 6);
  });
  it('en cuota decreciente la cuota es la primera (la más alta)', () => {
    const dec = { ...e, tipoCuota: 'decreciente' as const };
    expect(precioMaximoDesdeCuota(5000, dec)).toBeLessThan(precioMaximoDesdeCuota(5000, e));
    const c = cotizarCuotas({ precio: precioMaximoDesdeCuota(5000, dec), enganchePct: 15, tasaAnual: 8, anios: 25, inicio: '2027-01-01', tipoCuota: 'decreciente' });
    // es una aproximación (el cotizador cobra intereses por días del mes): menos de 2 % de diferencia
    expect(Math.abs(c.primeraCuota - 5000) / 5000).toBeLessThan(0.02);
  });
  it('por defecto: enganche 15 %, plazo 25 años y la tasa promedio de los bancos (sin la fila "Promedio")', () => {
    const ops = [opc({ tasaUsd: 7 }), opc({ id: 2, tasaUsd: 9 }), opc({ id: 3, entidad: 'Promedio del sistema bancario', tasaUsd: 1 })];
    expect(tasaPromedio(ops, 'US$')).toBe(8);
    const p = leerBusquedaCuota({ cuota: '5000', cmon: 'US$' }, ops)!;
    expect(p).toMatchObject({ cuota: 5000, moneda: 'US$', enganchePct: 15, anios: 25, tasaAnual: 8, tipoCuota: 'fija' });
    expect(leerBusquedaCuota({ cuota: '0' }, ops)).toBeNull();
    expect(leerBusquedaCuota({}, ops)).toBeNull();
  });
  it('con un banco elegido usa su tasa, y enganche y plazo se ajustan a lo permitido', () => {
    const ops = [opc({ id: 7, tasaQ: 8.5, enganchePct: 20, plazoMaxAnios: 20 })];
    const p = leerBusquedaCuota({ cuota: '30000', cmon: 'Q', banco: '7', eng: '10', plazo: '30' }, ops)!;
    expect(p).toMatchObject({ tasaAnual: 8.5, enganchePct: 20, anios: 20 });
    expect(ajustarBusqueda({ enganchePct: 99, anios: 0 })).toEqual({ enganchePct: 90, anios: 1 });
  });
  it('filtra las propiedades en venta que alcanzan, convirtiendo monedas; no cuenta rentas', () => {
    const props = [
      { id: 'a', operacion: 'Vender', precio: 100000, moneda: 'US$' },
      { id: 'b', operacion: 'Vender', precio: 3_000_000, moneda: 'Q' },   // ≈ US$ 400,000 a 7.5
      { id: 'c', operacion: 'Rentar', precio: 500, moneda: 'US$' },
      { id: 'd', operacion: 'Cualquiera de las dos', precio: 250000, moneda: 'US$' },
    ];
    expect(quePropiedadesAlcanzan(props, 260000, 'US$', 7.5).map((p) => p.id)).toEqual(['a', 'd']);
    expect(quePropiedadesAlcanzan(props, 500000, 'US$', 7.5).map((p) => p.id)).toEqual(['a', 'b', 'd']);
    // las 3 más cercanas por encima del máximo, de menor a mayor
    expect(masCercanasArriba(props, 50000, 'US$', 7.5, 3).map((p) => p.id)).toEqual(['a', 'd', 'b']);
    expect(masCercanasArriba(props, 260000, 'US$', 7.5, 3).map((p) => p.id)).toEqual(['b']);
  });
  it('las exclusivas nunca pasan el filtro del catálogo que alimenta la búsqueda', () => {
    expect(esPublicable({ estado: 'Publicada', privado: false, visibilidad: 'exclusiva' })).toBe(false);
  });
});

describe('Fase 2 · precalificación', () => {
  const buena = {
    propiedadId: 'P123ABC', banco: 'BAM', nombre: 'Lucía Herrera', nit: '1234567-8', ingresos: 35000, monedaIngresos: 'Quetzales (Q)',
    telefono: '5555 1234', correo: 'lucia@correo.com', autoriza: true,
  };
  it('acepta una solicitud completa y guarda el teléfono con 502', () => {
    const r = esquemaPrecalificacion.safeParse(buena);
    expect(r.success).toBe(true);
    if (r.success) { expect(r.data.telefono).toBe('50255551234'); expect(r.data.nit).toBe('1234567-8'); }
  });
  it('el NIT se normaliza y acepta K', () => {
    expect(normalizarNit('1234567 8')).toBe('1234567-8');
    expect(normalizarNit('123456-k')).toBe('123456-K');
    expect(normalizarNit('abc')).toBeNull();
    expect(normalizarNit('12')).toBeNull();
  });
  it('rechaza teléfono que no sea de 8 dígitos, correo malo, sin autorización, ingresos 0 y llaves extra', () => {
    const malo = (o: Record<string, unknown>) => esquemaPrecalificacion.safeParse({ ...buena, ...o }).success;
    expect(malo({ telefono: '5555123' })).toBe(false);
    expect(malo({ telefono: '555512345' })).toBe(false);
    expect(malo({ correo: 'lucia@correo' })).toBe(false);
    expect(malo({ autoriza: false })).toBe(false);
    expect(malo({ ingresos: 0 })).toBe(false);
    expect(malo({ nit: 'xx' })).toBe(false);
    expect(malo({ estado: 'precalificado' })).toBe(false); // nadie puede ponerse el estado desde afuera
    expect(malo({ monedaIngresos: 'Euros' })).toBe(false);
  });
  it('la tabla solo deja INSERTAR al público: RLS activo y sin permisos de lectura para anon', () => {
    const sql = readFileSync('supabase/migrations/fase2_cotizador.sql', 'utf8').toLowerCase();
    expect(sql).toContain('alter table precalificaciones enable row level security');
    expect(sql).toContain('grant insert on precalificaciones to anon');
    expect(sql).not.toMatch(/grant\s+[^;]*(select|update|delete)[^;]*to\s+anon/);
    expect(sql).not.toMatch(/for\s+(select|update|delete|all)\s+to\s+[^;]*anon/);
    expect(sql).toContain('for select');
    expect(sql).toMatch(/for select\s+to authenticated/);
  });
});
