import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LLAVE_BORRADOR, VIDA_BORRADOR_MS, borrarBorrador, guardarBorrador, leerBorrador } from '@/lib/cuenta/borrador';
import {
  anotarEvento, cuboDe, esBot, estadoParaDueno, resumirEventos, yaRegistrado, type EventoFila,
} from '@/lib/cuenta/eventos-puro';
import { conResultadoLogin, escaparLike, rutaSegura } from '@/lib/cuenta/rutas';
import { COLUMNAS_EXCLUSIVA, aTarjetaExclusiva, rangoPrecio, type FilaExclusiva } from '@/lib/exclusivas-publico';
import { esSesionConContrasena } from '@/lib/panel/sesion-equipo';
import { esPublicable } from '@/lib/propiedades-publica';

const leer = (ruta: string) => readFileSync(ruta, 'utf8');
const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString('base64url');
const jwt = (payload: Record<string, unknown>) => `${b64({ alg: 'HS256' })}.${b64(payload)}.firma`;

describe('Un usuario de Google nunca entra a /panel', () => {
  it('una sesión abierta con Google (oauth) no vale, aunque el usuario sea de la tabla equipo', () => {
    const t = jwt({ amr: [{ method: 'oauth', timestamp: 1 }] });
    expect(esSesionConContrasena({ app_metadata: { provider: 'google' } }, t)).toBe(false);
    // Mismo usuario con identidades unidas (correo + Google): cuenta CÓMO entró
    expect(esSesionConContrasena({ app_metadata: { provider: 'email' } }, t)).toBe(false);
  });
  it('una sesión con contraseña sí vale', () => {
    expect(esSesionConContrasena({ app_metadata: { provider: 'email' } }, jwt({ amr: [{ method: 'password', timestamp: 1 }] }))).toBe(true);
  });
  it('si mezcla métodos con oauth, no vale', () => {
    expect(esSesionConContrasena({ app_metadata: { provider: 'email' } }, jwt({ amr: [{ method: 'password' }, { method: 'oauth' }] }))).toBe(false);
  });
  it('sin dato de cómo entró, solo vale una cuenta de correo', () => {
    expect(esSesionConContrasena({ app_metadata: { provider: 'email' } }, jwt({}))).toBe(true);
    expect(esSesionConContrasena({ app_metadata: { provider: 'google' } }, jwt({}))).toBe(false);
    expect(esSesionConContrasena({ app_metadata: { provider: 'google' } }, 'basura')).toBe(false);
  });
  it('sin usuario no vale', () => {
    expect(esSesionConContrasena(null, jwt({ amr: [{ method: 'password' }] }))).toBe(false);
  });
  it('el proxy y el panel usan esa revisión', () => {
    expect(leer('proxy.ts')).toContain('esSesionConContrasena');
    expect(leer('lib/panel/auth.ts')).toContain('esSesionConContrasena');
  });
  it('la entrada de Google nunca lleva a /panel ni a /login', () => {
    expect(rutaSegura('/panel/propiedades')).toBe('/mi-cuenta');
    expect(rutaSegura('/panel')).toBe('/mi-cuenta');
    expect(rutaSegura('/login')).toBe('/mi-cuenta');
  });
});

describe('Rutas de regreso', () => {
  it('solo rutas internas', () => {
    expect(rutaSegura('/vender')).toBe('/vender');
    expect(rutaSegura('/exclusivas', '/')).toBe('/exclusivas');
    for (const mala of ['https://malo.com', '//malo.com', '/\\malo.com', 'vender', '', null, undefined, 5]) expect(rutaSegura(mala)).toBe('/mi-cuenta');
  });
  it('agrega el resultado del login', () => {
    expect(conResultadoLogin('/vender', 'ok')).toBe('/vender?login=ok');
    expect(conResultadoLogin('/propiedad/P1?x=1', 'error')).toBe('/propiedad/P1?x=1&login=error');
  });
  it('escapa los comodines del correo', () => {
    expect(escaparLike('ana_perez%@correo.com')).toBe('ana\\_perez\\%@correo.com');
  });
});

describe('El borrador de /vender se restaura después del login', () => {
  const almacen = () => {
    const m = new Map<string, string>();
    return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); }, removeItem: (k: string) => { m.delete(k); }, m };
  };
  const borrador = { respuestas: { 'Nombre completo': 'Ana Pérez', 'Precio que espera': 450000, Dormitorios: 3 }, textos: { 'Precio que espera': '450,000' }, paso: 7 };

  it('se guarda y vuelve igual (incluido el texto con comas y el paso)', () => {
    const a = almacen();
    expect(guardarBorrador(a, borrador, 1000)).toBe(true);
    expect(leerBorrador(a, 5000)).toEqual(borrador);
  });
  it('vence a las 2 horas y se borra solo', () => {
    const a = almacen();
    guardarBorrador(a, borrador, 0);
    expect(leerBorrador(a, VIDA_BORRADOR_MS + 1)).toBeNull();
    expect(a.m.has(LLAVE_BORRADOR)).toBe(false);
  });
  it('un borrador dañado no rompe nada', () => {
    const a = almacen();
    a.setItem(LLAVE_BORRADOR, '{no es json');
    expect(leerBorrador(a)).toBeNull();
    a.setItem(LLAVE_BORRADOR, JSON.stringify({ respuestas: [], guardado: 1 }));
    expect(leerBorrador(a, 2)).toBeNull();
  });
  it('se puede borrar después de restaurar o de enviar', () => {
    const a = almacen();
    guardarBorrador(a, borrador);
    borrarBorrador(a);
    expect(leerBorrador(a)).toBeNull();
  });
  it('si el navegador no deja guardar, no se cae', () => {
    const roto = { getItem: () => { throw new Error('x'); }, setItem: () => { throw new Error('x'); }, removeItem: () => { throw new Error('x'); } };
    expect(guardarBorrador(roto, borrador)).toBe(false);
    expect(leerBorrador(roto)).toBeNull();
  });
  it('el formulario guarda antes de ir a Google, restaura al volver y exige entrar solo si Google está activo', () => {
    const f = leer('components/Formulario.tsx');
    expect(f).toContain('guardarBorrador');
    expect(f).toContain('leerBorrador');
    expect(f).toContain('Para publicar y seguir su propiedad, entre con su cuenta de Google');
    const v = leer('app/vender/page.tsx');
    expect(v).toContain('exigir: disponible && !yo');
  });
});

describe('Eventos de la propiedad', () => {
  it('no cuenta robots ni agentes vacíos', () => {
    expect(esBot('')).toBe(true);
    expect(esBot(null)).toBe(true);
    expect(esBot('Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)')).toBe(true);
    expect(esBot('WhatsApp/2.23.20 A')).toBe(true);
    expect(esBot('curl/8.4.0 something')).toBe(true);
    expect(esBot('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1')).toBe(false);
    expect(esBot('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0 Safari/537.36')).toBe(false);
  });
  it('una vista por visitante por día; los clics, una por hora', () => {
    const t = Date.UTC(2026, 11, 14, 18, 0); // 12:00 en Guatemala
    expect(yaRegistrado(undefined, 'vista', 'P1', t)).toBe(false);
    const c = anotarEvento(undefined, 'vista', 'P1', t);
    expect(yaRegistrado(c, 'vista', 'P1', t + 3 * 3600e3)).toBe(true); // mismo día
    expect(yaRegistrado(c, 'vista', 'P1', t + 24 * 3600e3)).toBe(false); // día siguiente
    expect(yaRegistrado(c, 'vista', 'P2', t)).toBe(false); // otra propiedad
    const w = anotarEvento(c, 'whatsapp', 'P1', t);
    expect(yaRegistrado(w, 'whatsapp', 'P1', t + 30 * 60e3)).toBe(true);
    expect(yaRegistrado(w, 'whatsapp', 'P1', t + 2 * 3600e3)).toBe(false);
  });
  it('el día cambia a medianoche de Guatemala, no de UTC', () => {
    const a = Date.UTC(2026, 11, 14, 5, 59); // 23:59 del 13
    const b = Date.UTC(2026, 11, 14, 6, 1); // 00:01 del 14
    expect(cuboDe('vista', a)).not.toBe(cuboDe('vista', b));
  });
  it('la cookie no crece sin límite', () => {
    let c: string | undefined;
    for (let i = 0; i < 100; i++) c = anotarEvento(c, 'vista', `P${i}`, 1e12);
    expect(c!.split('|').length).toBeLessThanOrEqual(40);
  });
  it('el navegador no puede registrar precalificaciones directo (las anota el servidor)', () => {
    const s = leer('lib/cuenta/eventos.ts');
    expect(s).toContain('TIPOS_DESDE_NAVEGADOR');
    expect(leer('lib/precalificacion-acciones.ts')).toContain("tipo: 'precalificacion'");
  });
  it('solo registra propiedades públicas, y no cuenta al equipo ni al dueño', () => {
    const s = leer('lib/cuenta/eventos.ts');
    expect(s).toContain('esPublicable(p)');
    expect(s).toContain('miembroActual()');
    expect(s).toContain('p.propietario_id === yo.id');
  });
});

describe('Panel del propietario: solo sus propiedades y solo conteos', () => {
  const ahora = Date.UTC(2026, 11, 14, 12);
  const dia = 24 * 3600e3;
  const ev = (propiedad_id: string, tipo: string, haceDias: number): EventoFila => ({ propiedad_id, tipo, fecha: new Date(ahora - haceDias * dia).toISOString() });

  it('cuenta últimos 30 días y total, por tipo', () => {
    const r = resumirEventos([
      ev('P1', 'vista', 1), ev('P1', 'vista', 10), ev('P1', 'vista', 45),
      ev('P1', 'whatsapp', 2), ev('P1', 'agendar', 3), ev('P1', 'precalificacion', 40), ev('P1', 'cotizacion', 5),
    ], ['P1'], ahora);
    expect(r.P1.total).toEqual({ vista: 3, whatsapp: 1, agendar: 1, precalificacion: 1, cotizacion: 1 });
    expect(r.P1.ultimos30).toEqual({ vista: 2, whatsapp: 1, agendar: 1, precalificacion: 0, cotizacion: 1 });
  });
  it('los eventos de propiedades ajenas nunca suman ni aparecen', () => {
    const r = resumirEventos([ev('P1', 'vista', 1), ev('AJENA', 'vista', 1), ev('AJENA', 'whatsapp', 1)], ['P1'], ahora);
    expect(Object.keys(r)).toEqual(['P1']);
    expect(r.P1.total.vista).toBe(1);
    expect(r.P1.total.whatsapp).toBe(0);
  });
  it('vistas por semana: la última barra son los últimos 7 días', () => {
    const r = resumirEventos([ev('P1', 'vista', 0.5), ev('P1', 'vista', 6), ev('P1', 'vista', 8), ev('P1', 'vista', 60)], ['P1'], ahora, 8);
    expect(r.P1.vistasPorSemana).toHaveLength(8);
    expect(r.P1.vistasPorSemana[7]).toBe(2);
    expect(r.P1.vistasPorSemana[6]).toBe(1);
    expect(r.P1.vistasPorSemana.reduce((a, b) => a + b, 0)).toBe(3); // la de hace 60 días queda fuera del gráfico
  });
  it('ignora tipos raros y fechas del futuro', () => {
    const r = resumirEventos([ev('P1', 'hack', 1), ev('P1', 'vista', -2)], ['P1'], ahora);
    expect(r.P1.total.vista).toBe(0);
  });
  it('la consulta de la cuenta filtra por propietario_id y no trae datos de compradores', () => {
    const s = leer('lib/cuenta/datos.ts');
    expect(s).toContain(".eq('propietario_id', userId)");
    for (const prohibido of ['nit', 'ingresos', 'precalificaciones', 'compradores', 'telefono']) expect(s.toLowerCase()).not.toContain(prohibido);
    const pagina = leer('app/mi-cuenta/page.tsx');
    expect(pagina).toContain('usuarioActual()');
    expect(pagina).toContain('cargarCuenta(yo.id)');
  });
  it('estado que ve el dueño', () => {
    expect(estadoParaDueno({ estado: 'Publicada' })).toBe('Publicada');
    expect(estadoParaDueno({ estado: 'Esperando fotos', visibilidad: 'abierta' })).toBe('Pendiente de fotos');
    expect(estadoParaDueno({ estado: 'Esperando fotos', visibilidad: 'exclusiva' })).toBe('Exclusiva en proceso');
    expect(estadoParaDueno({ estado: 'Publicada', visibilidad: 'exclusiva' })).toBe('Exclusiva en proceso');
    expect(estadoParaDueno({ estado: 'Vendida', visibilidad: 'exclusiva' })).toBe('Vendida');
  });
});

describe('Exclusivas: nada público sin sesión y solo datos seguros', () => {
  const fila: FilaExclusiva = {
    id: 'PEX1', tipo: 'Apartamento', zona: 'Zona 15', operacion: 'Vender', moneda: 'US$', precio: 472500,
    precio_renta: null, moneda_renta: null, dormitorios: 3, m2_construccion: 180,
  };

  it('el catálogo y lo público descartan las exclusivas', () => {
    expect(esPublicable({ estado: 'Publicada', privado: true, visibilidad: 'exclusiva' })).toBe(false);
    expect(esPublicable({ estado: 'Publicada', privado: false, visibilidad: 'exclusiva' })).toBe(false);
    expect(esPublicable({ estado: 'Publicada', privado: false, visibilidad: 'abierta' })).toBe(true);
  });
  it('todas las consultas públicas excluyen las exclusivas', () => {
    for (const ruta of ['lib/propiedades.ts', 'lib/sintonia-conteo.ts', 'lib/acciones.ts']) {
      expect(leer(ruta), ruta).toContain("neq('visibilidad', 'exclusiva')");
    }
    // la ficha, el cotizador y su imagen para redes salen de obtenerPublica
    for (const ruta of ['app/propiedad/[id]/page.tsx', 'app/propiedad/[id]/opengraph-image.tsx', 'app/propiedad/[id]/cotizar/page.tsx']) {
      expect(leer(ruta), ruta).toContain('obtenerPublica');
    }
  });
  it('/exclusivas pide sesión antes de leer nada', () => {
    const s = leer('app/exclusivas/page.tsx');
    expect(s.indexOf('if (!yo)')).toBeGreaterThan(-1);
    expect(s.indexOf('if (!yo)')).toBeLessThan(s.indexOf('listarExclusivas()'));
    const a = leer('lib/exclusivas-acciones.ts');
    expect(a).toContain('usuarioActual()');
    expect(a).toContain("visibilidad !== 'exclusiva'");
  });
  it('la tarjeta no trae edificio, dirección, precio exacto ni datos del dueño', () => {
    const t = aTarjetaExclusiva({ ...fila, condominio: 'Torre Secreta', respuestas: { 'Dirección exacta': '5a Av 1-23' }, precio_minimo: 400000 } as FilaExclusiva, 'https://foto');
    const texto = JSON.stringify(t);
    expect(texto).not.toContain('Torre Secreta');
    expect(texto).not.toContain('5a Av');
    expect(texto).not.toContain('472500');
    expect(texto).not.toContain('472,500');
    expect(Object.keys(t).sort()).toEqual(['dormitorios', 'foto', 'id', 'm2', 'rango', 'rangoRenta', 'tipo', 'zona'].sort());
    for (const col of ['condominio', 'respuestas', 'propietario', 'token', 'precio_q']) expect(COLUMNAS_EXCLUSIVA).not.toContain(col);
  });
  it('el rango redondeado contiene el precio sin darlo', () => {
    expect(rangoPrecio(472500, 'US$')).toBe('US$ 450,000 – 500,000');
    expect(rangoPrecio(3_200_000, 'Quetzales (Q)')).toBe('Q 3,000,000 – 3,500,000');
    // En un escalón exacto, el precio queda al centro (no en un extremo)
    expect(rangoPrecio(500000, 'US$')).toBe('US$ 450,000 – 550,000');
    for (const p of [95_000, 123_456, 250_000, 810_000, 1_950_000]) {
      const [bajo, alto] = rangoPrecio(p, 'US$').replace('US$ ', '').split(' – ').map((x) => Number(x.replace(/,/g, '')));
      expect(bajo).toBeLessThan(p);
      expect(alto).toBeGreaterThan(p);
    }
  });
  it('rentas se muestran con "/ mes"', () => {
    const t = aTarjetaExclusiva({ ...fila, operacion: 'Rentar', precio: 8500, moneda: 'Quetzales (Q)' }, null);
    expect(t.rango).toBe('Q 8,000 – 9,000 / mes');
    expect(aTarjetaExclusiva({ ...fila, operacion: 'Vender y rentar', precio_renta: 3200, moneda_renta: 'US$' }, null).rangoRenta).toBe('US$ 3,000 – 3,500 / mes');
  });
});

describe('Google no configurado', () => {
  it('el botón avisa en vez de romperse', () => {
    const b = leer('components/cuenta/BotonGoogle.tsx');
    expect(b).toContain('El acceso con Google estará disponible pronto');
    expect(b).toContain('if (!disponible)');
  });
  it('/vender se envía sin login si Google no está activo', () => {
    const a = leer('lib/acciones.ts');
    expect(a).toContain('(await googleDisponible())');
    expect(a).toContain('propietario_id: yo.id');
    expect(a).toContain('propietario_correo_google: yo.correo');
  });
  it('el callback enlaza propiedades del mismo correo y no cambia el rol de nadie', () => {
    expect(leer('app/auth/callback/route.ts')).toContain('vincularPropiedadesPorCorreo');
    const p = leer('lib/cuenta/perfil.ts');
    expect(p).toContain(".is('propietario_id', null)");
    expect(p).toContain('u.confirmado');
    expect(p).not.toMatch(/update\(\{[^}]*rol/);
  });
});
