import { describe, expect, it } from 'vitest';
import { calcularResumen } from '../lib/panel/resumen';
import type { PanelComprador, PanelPropiedad } from '../lib/panel/tipos';

const AHORA = Date.parse('2026-12-09T15:00:00Z'); // miércoles; la semana empieza el lunes 7 dic

const prop = (o: Partial<PanelPropiedad>): PanelPropiedad => ({
  id: 'P1', fecha: '2026-12-08T10:00:00Z', estado: 'Publicada', estadoFecha: null, privado: false, visibilidad: 'abierta', revisada: true, operacion: 'Vender', tipo: 'Casa', zona: 'Zona 10',
  condominio: '', moneda: 'Q', precio: 1_000_000, precioQ: 1_000_000, precioMinimo: 900_000, direccion: 'x', servicio: '', condominioNota: '', precioRenta: null, monedaRenta: 'Q', bancoHipoteca: '', abogado: '', fotosDespues: false,
  fotosProfesionales: false, estudioInmobo: '', avaluoUrl: '', estudioUrl: '', correo: '', correoGoogle: '', propietario: 'Ana Pérez',
  telefono: '50255550000', tokenFotos: 'a'.repeat(32), fotos: ['f.jpg'], ...o,
});
const comp = (o: Partial<PanelComprador>): PanelComprador => ({
  id: 'C1', fecha: '2026-12-02T10:00:00Z', estado: 'Activo', estadoFecha: null, nombre: 'Luis Gómez', telefono: '50255551111', correo: '', operacion: 'Comprar',
  busca: 'Comprar casa, hasta Q2,000,000', zonas: ['Zona 10'], plazo: '', pago: '', estiloVida: '', presupuestoMaxQ: 2_000_000, ...o,
});

describe('resumen del panel', () => {
  const r = calcularResumen({
    ahora: AHORA, tipoCambio: 7.7,
    propiedades: [prop({}), prop({ id: 'P2', estado: 'Esperando fotos', fotos: [], precioQ: 500_000 }), prop({ id: 'P3', estado: 'Vendida', fecha: '2026-10-01T10:00:00Z' })],
    compradores: [comp({}), comp({ id: 'C2', estado: 'Inactivo', nombre: 'Otro', zonas: ['Zona 14'] })],
    sintonias: [{ compradorId: 'C1', propiedadId: 'P1', score: 90, tipo: 'Sintonía', explicacion: '' }, { compradorId: 'C1', propiedadId: 'P2', score: 55, tipo: 'Casi', explicacion: '' }],
    historial: [
      { creado: '2026-12-08T12:00:00Z', tipo: 'propiedad', ref_id: 'P3', estado_anterior: 'Publicada', estado_nuevo: 'Vendida' },
      { creado: '2026-12-01T12:00:00Z', tipo: 'comprador', ref_id: 'C2', estado_anterior: 'Activo', estado_nuevo: 'Inactivo' },
    ],
  });

  it('indicadores', () => {
    const k = Object.fromEntries(r.kpis.map((x) => [x.titulo, x.valor]));
    expect(k['Propiedades activas']).toBe(2);
    expect(k['Valor del inventario']).toBe('Q 1.5 M');
    expect(k['Comisión potencial']).toBe('Q 75 mil'); // 5% de 1.5 M
    expect(k['Compradores activos']).toBe(1);
    expect(k['Demanda registrada']).toBe('Q 2.0 M');
    expect(k['Sintonías altas']).toBe(1);
  });
  it('12 semanas, entradas y salidas en la semana correcta', () => {
    expect(r.semanas.etiquetas).toHaveLength(12);
    expect(r.semanas.entradas[11]).toBe(2); // P1 y P2 entraron el 8 dic (semana actual)
    expect(r.semanas.salidas[11]).toBe(1); // P3 vendida el 8 dic
    expect(r.semanas.entradas[10]).toBe(2); // C1 y C2 entraron el 2 dic (semana anterior)
    expect(r.semanas.salidas[10]).toBe(1); // C2 inactivo el 1 dic
  });
  it('zonas, hueco y propiedades sin fotos', () => {
    expect(r.zonas[0]).toEqual({ zona: 'Zona 10', propiedades: 2, compradores: 1 });
    expect(r.sinFotos.map((p) => p.id)).toEqual(['P2']);
  });
  it('actividad reciente ordenada y sin duplicar altas', () => {
    expect(r.actividad[0].resto).toContain('pasó a vendida');
    expect(r.actividad.every((e, i, a) => i === 0 || a[i - 1].t >= e.t)).toBe(true);
  });
});
