import { describe, expect, it } from 'vitest';
import casos from '../referencia/casos-de-prueba.json';
import {
  conComas, esCorreoValido, esTelefonoGT, extensionDocumento, numeroDeTexto, telefonoGT, terrenoEnM2, varasAM2,
} from '../lib/campos';
import { FORM_PROPIETARIO, incluyeRenta, incluyeVenta, limpiarOcultos } from '../lib/formularios';
import { type Fila, aPublica, esPublicable, montosPublicos } from '../lib/propiedades-publica';
import { tituloDe } from '../lib/propiedades-texto';
import { prepararPropiedad } from '../lib/propietario';
import { type Respuestas, evaluar } from '../lib/sintonia';
import { validarRespuestas } from '../lib/validacion';

/** Un propietario completo que quiere vender una casa (abierta al público). */
type Datos = Record<string, string | number | string[]>;
const ventaCasa = (): Datos => ({
  '¿Cómo quiere publicar su propiedad?': 'Abierta al público',
  'Nombre completo': 'Ana Pérez', 'Número de WhatsApp': '55551234', 'Correo electrónico': 'ana@correo.com',
  '¿Cuál es su relación con la propiedad?': 'Soy el propietario', '¿Qué tipo de servicio le interesa?': 'Servicio integral hasta el cierre',
  '¿Está publicada con otra inmobiliaria o en redes sociales?': 'No', '¿Acepta que la compartamos con otros asesores para venderla más rápido?': 'Sí',
  '¿Quiere vender o rentar?': 'Vender', Moneda: 'Dólares (US$)', 'Precio que espera': 500000, 'Precio mínimo que aceptaría': 450000,
  'Moneda de la renta': 'Quetzales (Q)',
  '¿Para cuándo necesita cerrar?': 'Sin prisa', '¿Acepta compradores con crédito bancario?': 'Sí', '¿Aceptaría permuta?': 'No',
  '¿Cuenta con avalúo?': 'No', '¿Tiene estudio de mercado?': 'No', '¿Tiene hipoteca o gravamen vigente?': 'No',
  'Tipo de propiedad': 'Casa en condominio', 'Zona o municipio': 'Zona 16', 'Dirección exacta': '5a avenida 10-20, zona 16',
  'Nombre del condominio o edificio': 'Condominio Los Pinos', Seguridad: 'Condominio cerrado con garita',
  'Cuota de mantenimiento mensual': 800, 'Cuota de mantenimiento mensual [moneda]': 'Quetzales (Q)',
  Dormitorios: 4, 'Baños completos': 3, Parqueos: '10+', 'Metros cuadrados de construcción': 350,
  Terreno: 600, 'Unidad del terreno': 'varas²', Niveles: 2, 'Año de construcción': 2015,
  'Estado de la propiedad': 'Lista para habitar', '¿Se entrega amueblada?': 'No',
  '¿Qué ambientes tiene?': ['Estudio / oficina en casa', 'Jardín', 'Terraza'],
  '¿Qué días se puede visitar?': ['Todos los días'], '¿En qué horario?': ['Mañana'], '¿Quién abre la propiedad para las visitas?': 'Yo',
});
const ok = (e: unknown) => validarRespuestas(FORM_PROPIETARIO, e);
const sin = (o: Datos, ...llaves: string[]) => { const c = { ...o }; llaves.forEach((k) => delete c[k]); return c; };

describe('Fase 1 · montos según la operación', () => {
  it('Vender: pide el precio de venta y no la renta', () => {
    expect(ok(ventaCasa()).ok).toBe(true);
    expect(ok(sin(ventaCasa(), 'Precio que espera')).ok).toBe(false);
    expect(ok(sin(ventaCasa(), 'Precio mínimo que aceptaría')).ok).toBe(false);
  });
  it('Rentar: pide renta, mantenimiento y amueblada; ya no pide precio de venta, crédito ni permuta', () => {
    const renta = sin(ventaCasa(), 'Precio que espera', 'Precio mínimo que aceptaría', '¿Acepta compradores con crédito bancario?', '¿Aceptaría permuta?', '¿Se entrega amueblada?');
    renta['¿Quiere vender o rentar?'] = 'Rentar';
    expect(ok(renta).ok).toBe(false); // falta la renta
    const completa = { ...renta, 'Renta mensual': 12500, '¿La renta incluye mantenimiento?': 'Sí', '¿Se renta amueblada?': 'Semi amueblada' };
    const r = ok(completa);
    expect(r.ok).toBe(true);
    expect(ok(sin(completa, '¿La renta incluye mantenimiento?')).ok).toBe(false);
    expect(ok(sin(completa, '¿Se renta amueblada?')).ok).toBe(false);
  });
  it('Cualquiera de las dos: pide los dos bloques', () => {
    const ambas = { ...ventaCasa(), '¿Quiere vender o rentar?': 'Cualquiera de las dos' };
    expect(ok(ambas).ok).toBe(false); // falta la renta
    const completa = { ...ambas, 'Renta mensual': 4000, '¿La renta incluye mantenimiento?': 'No', '¿Se renta amueblada?': 'Sin amueblar' };
    expect(ok(completa).ok).toBe(true);
    expect(incluyeVenta({ '¿Quiere vender o rentar?': 'Cualquiera de las dos' })).toBe(true);
    expect(incluyeRenta({ '¿Quiere vender o rentar?': 'Cualquiera de las dos' })).toBe(true);
    expect(incluyeRenta({ '¿Quiere vender o rentar?': 'Vender' })).toBe(false);
  });
  it('lo oculto se descarta: al vender no se guarda la renta que quedó escrita', () => {
    const r = ok({ ...ventaCasa(), 'Renta mensual': 9999, '¿Se renta amueblada?': 'Amueblada' });
    expect(r.ok).toBe(true);
    if (r.ok) { expect(r.respuestas['Renta mensual']).toBeUndefined(); expect(r.respuestas['¿Se renta amueblada?']).toBeUndefined(); }
  });
  it('la ficha pública muestra solo los montos de la operación', () => {
    const base = { precio: 500000, moneda: 'US$', precioRenta: 4000, monedaRenta: 'Q' };
    expect(montosPublicos({ ...base, operacion: 'Vender', precioRenta: null })).toEqual({ venta: { moneda: 'US$', valor: 500000 }, renta: null });
    expect(montosPublicos({ ...base, operacion: 'Rentar', precioRenta: null })).toEqual({ venta: null, renta: { moneda: 'US$', valor: 500000 } });
    expect(montosPublicos({ ...base, operacion: 'Cualquiera de las dos' })).toEqual({ venta: { moneda: 'US$', valor: 500000 }, renta: { moneda: 'Q', valor: 4000 } });
  });
  it('guarda precio de venta, renta y moneda en sus columnas', () => {
    const v = ok({ ...ventaCasa(), '¿Quiere vender o rentar?': 'Cualquiera de las dos', 'Renta mensual': 4000, '¿La renta incluye mantenimiento?': 'No', '¿Se renta amueblada?': 'Sin amueblar' });
    if (!v.ok) throw new Error('debía validar');
    const f = prepararPropiedad(v.respuestas, 7.7);
    expect(f.precio).toBe(500000);
    expect(f.precio_q).toBe(3850000);
    expect(f.precio_renta).toBe(4000);
    expect(f.moneda_renta).toBe('Quetzales (Q)');
    const soloRenta = ok({ ...sin(ventaCasa(), 'Precio que espera', 'Precio mínimo que aceptaría'), '¿Quiere vender o rentar?': 'Rentar', 'Moneda de la renta': 'Dólares (US$)', 'Renta mensual': 3000, '¿La renta incluye mantenimiento?': 'Sí', '¿Se renta amueblada?': 'Amueblada' });
    if (!soloRenta.ok) throw new Error('debía validar');
    const g = prepararPropiedad(soloRenta.respuestas, 7.7);
    expect(g.precio).toBe(3000); // si solo se renta, `precio` es la renta mensual
    expect(g.moneda).toBe('Dólares (US$)');
  });
});

describe('Fase 1 · formato con comas', () => {
  it('pone comas mientras se escribe y guarda el número limpio', () => {
    expect(conComas('1250000')).toBe('1,250,000');
    expect(conComas('1,250,0')).toBe('12,500'); // al borrar/insertar, se reacomodan las comas
    expect(conComas('999')).toBe('999');
    expect(conComas('1000')).toBe('1,000');
    expect(conComas('abc12x3')).toBe('123');
    expect(conComas('1234.567')).toBe('1,234.56');
    expect(conComas('.5')).toBe('0.5');
    expect(numeroDeTexto('1,250,000')).toBe(1250000);
    expect(numeroDeTexto('1,234.50')).toBe(1234.5);
    expect(numeroDeTexto('')).toBeNull();
    expect(numeroDeTexto('.')).toBeNull();
  });
});

describe('Fase 1 · terreno en varas²', () => {
  it('1 vara² = 0.6987 m²', () => {
    expect(varasAM2(1)).toBe(0.7);
    expect(varasAM2(1000)).toBe(698.7);
    expect(terrenoEnM2(600, 'varas²')).toBe(419.22);
    expect(terrenoEnM2(600, 'm²')).toBe(600);
    expect(terrenoEnM2(null, 'varas²')).toBeNull();
  });
  it('se guarda el equivalente en m² (columna y respuestas) y el motor lo usa', () => {
    const v = ok(ventaCasa());
    if (!v.ok) throw new Error('debía validar');
    const f = prepararPropiedad(v.respuestas, 7.7);
    expect(f.m2_terreno).toBe(419.22);
    expect(f.respuestas['Metros cuadrados de terreno']).toBe(419.22);
    expect(f.respuestas['Terreno']).toBe(600); // lo que escribió
    expect(f.respuestas['Unidad del terreno']).toBe('varas²');
    // un comprador que pide 400 m² de terreno: 419 m² alcanza
    const comprador = { ...(casos.compradores[0] as unknown as Datos), 'Metros cuadrados de terreno que busca (aproximado)': 400 } as unknown as Respuestas;
    const r = evaluar(comprador, f.respuestas as Respuestas, 7.7);
    expect(r?.explicacion ?? '').not.toContain('m² de terreno (pidió');
  });
});

describe('Fase 1 · teléfono y correo', () => {
  it('el teléfono de Guatemala tiene exactamente 8 dígitos', () => {
    expect(esTelefonoGT('55551234')).toBe(true);
    expect(esTelefonoGT('5555 1234')).toBe(true);
    expect(esTelefonoGT('5555-1234')).toBe(true);
    expect(esTelefonoGT('5555123')).toBe(false);
    expect(esTelefonoGT('555512345')).toBe(false);
    expect(esTelefonoGT('50255551234')).toBe(false);
    expect(telefonoGT('5555 1234')).toBe('55551234');
  });
  it('el formulario rechaza teléfonos que no sean de 8 dígitos y guarda con 502', () => {
    expect(ok({ ...ventaCasa(), 'Número de WhatsApp': '5555123' }).ok).toBe(false);
    expect(ok({ ...ventaCasa(), 'Número de WhatsApp': '555512345' }).ok).toBe(false);
    const r = ok({ ...ventaCasa(), 'Número de WhatsApp': '5555 1234' });
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.respuestas['Número de WhatsApp']).toBe('50255551234');
  });
  it('el correo necesita @ y un dominio con punto', () => {
    for (const bueno of ['ana@correo.com', 'a.b+c@mi-dominio.com.gt']) expect(esCorreoValido(bueno)).toBe(true);
    for (const malo of ['ana', 'ana@', 'ana@correo', 'ana@correo.', '@correo.com', 'ana@@correo.com', 'ana correo@x.com', 'ana@correo.c']) expect(esCorreoValido(malo)).toBe(false);
    expect(ok({ ...ventaCasa(), 'Correo electrónico': 'ana@correo' }).ok).toBe(false);
    expect(ok({ ...ventaCasa(), 'Correo electrónico': 'ana@correo.com' }).ok).toBe(true);
  });
});

describe('Fase 1 · lo confidencial y las exclusivas no salen en lo público', () => {
  const fila = (extra: Partial<Fila> = {}): Fila => {
    const v = ok(ventaCasa());
    if (!v.ok) throw new Error('debía validar');
    const f = prepararPropiedad(v.respuestas, 7.7);
    return {
      id: 'P123ABC', creado: '2026-12-01T00:00:00Z', operacion: f.operacion, tipo: f.tipo, zona: f.zona, condominio: f.condominio,
      moneda: f.moneda, precio: f.precio, precio_q: f.precio_q, dormitorios: f.dormitorios, banos: f.banos, parqueos: f.parqueos,
      m2_construccion: f.m2_construccion, m2_terreno: f.m2_terreno, respuestas: f.respuestas, ...extra,
    };
  };

  it('el nombre del edificio no aparece en nada de lo público', () => {
    const f = fila();
    expect(f.condominio).toBe('Condominio Los Pinos'); // sí se guarda, para el equipo
    const p = aPublica(f, []);
    const todo = JSON.stringify(p) + tituloDe(p);
    expect(todo).not.toContain('Los Pinos');
    expect(todo).not.toContain('condominio:');
    expect(Object.keys(p)).not.toContain('condominio');
  });
  it('tampoco salen dirección, precio mínimo, ni datos del propietario', () => {
    const todo = JSON.stringify(aPublica(fila(), []));
    for (const secreto of ['5a avenida', '450000', 'Ana Pérez', '55551234', 'ana@correo.com']) expect(todo).not.toContain(secreto);
  });
  it('el título público es solo el tipo de propiedad', () => {
    expect(tituloDe({ tipo: 'Casa en condominio' })).toBe('Casa en condominio');
  });
  it('una exclusiva queda privada y no es publicable', () => {
    const v = ok({ ...ventaCasa(), '¿Cómo quiere publicar su propiedad?': 'Exclusiva INMOBO', '¿Tiene abogado de confianza?': 'No, quiero el abogado aliado de INMOBO' });
    if (!v.ok) throw new Error('debía validar');
    const f = prepararPropiedad(v.respuestas, 7.7);
    expect(f.visibilidad).toBe('exclusiva');
    expect(f.privado).toBe(true);
    expect(f.fotos_profesionales).toBe(true);
    expect(esPublicable({ estado: 'Publicada', privado: f.privado, visibilidad: f.visibilidad })).toBe(false);
    expect(esPublicable({ estado: 'Publicada', privado: false, visibilidad: 'exclusiva' })).toBe(false); // aunque alguien la marque pública
    expect(esPublicable({ estado: 'Publicada', privado: false, visibilidad: 'abierta' })).toBe(true);
    expect(esPublicable({ estado: 'Esperando fotos', privado: false, visibilidad: 'abierta' })).toBe(false);
    // las abiertas se publican como siempre
    const a = prepararPropiedad(ok(ventaCasa()).ok ? (ok(ventaCasa()) as { respuestas: Record<string, string | number> }).respuestas : {}, 7.7);
    expect(a.visibilidad).toBe('abierta');
    expect(a.privado).toBe(false);
  });
  it('la pregunta del abogado solo aplica a exclusivas', () => {
    const abierta = ok({ ...ventaCasa(), '¿Tiene abogado de confianza?': 'Sí' });
    if (abierta.ok) expect(abierta.respuestas['¿Tiene abogado de confianza?']).toBeUndefined();
  });
});

describe('Fase 1 · preguntas condicionales y campos nuevos', () => {
  it('hipoteca: si es Sí pide el banco; si es Otro pide cuál', () => {
    const hip = { ...ventaCasa(), '¿Tiene hipoteca o gravamen vigente?': 'Sí' };
    expect(ok(hip).ok).toBe(false);
    expect(ok({ ...hip, '¿Con qué banco?': 'BAM' }).ok).toBe(true);
    expect(ok({ ...hip, '¿Con qué banco?': 'Otro' }).ok).toBe(false);
    expect(ok({ ...hip, '¿Con qué banco?': 'Otro', '¿Cuál otro banco?': 'Banrural' }).ok).toBe(true);
  });
  it('estudio de mercado de INMOBO: se pregunta si no tiene avalúo ni estudio (y es abierta)', () => {
    const r = limpiarOcultos(FORM_PROPIETARIO, { ...ventaCasa(), '¿Desea que INMOBO le haga un estudio de mercado para definir el precio?': 'Sí' });
    expect(r['¿Desea que INMOBO le haga un estudio de mercado para definir el precio?']).toBe('Sí');
    const conAvaluo = limpiarOcultos(FORM_PROPIETARIO, { ...ventaCasa(), '¿Cuenta con avalúo?': 'Sí', '¿Desea que INMOBO le haga un estudio de mercado para definir el precio?': 'Sí' });
    expect(conAvaluo['¿Desea que INMOBO le haga un estudio de mercado para definir el precio?']).toBeUndefined();
    const excl = limpiarOcultos(FORM_PROPIETARIO, { ...ventaCasa(), '¿Cómo quiere publicar su propiedad?': 'Exclusiva INMOBO', '¿Desea que INMOBO le haga un estudio de mercado para definir el precio?': 'Sí' });
    expect(excl['¿Desea que INMOBO le haga un estudio de mercado para definir el precio?']).toBeUndefined();
  });
  it('dormitorios, baños y parqueos: del 1 al 10 y "10+"', () => {
    expect(ok({ ...ventaCasa(), Dormitorios: 0 }).ok).toBe(false);
    expect(ok({ ...ventaCasa(), Dormitorios: 11 }).ok).toBe(false);
    expect(ok({ ...ventaCasa(), Dormitorios: '10+' }).ok).toBe(true);
    expect(ok({ ...ventaCasa(), Dormitorios: 10 }).ok).toBe(true);
    expect(prepararPropiedad((ok(ventaCasa()) as { respuestas: Record<string, string | number> }).respuestas, 7.7).parqueos).toBe(10);
  });
  it('remodelación: pide año y qué se remodeló solo si hubo', () => {
    const rem = { ...ventaCasa(), '¿Ha tenido remodelaciones?': 'Sí' };
    expect(ok(rem).ok).toBe(false);
    expect(ok({ ...rem, 'Última remodelación': 2022, '¿Qué se remodeló?': 'Cocina y baños' }).ok).toBe(true);
    expect(ok({ ...rem, 'Última remodelación': 1500, '¿Qué se remodeló?': 'Cocina' }).ok).toBe(false);
  });
  it('en planos o preventa pregunta por la cesión de derechos', () => {
    const planos = { ...ventaCasa(), 'Estado de la propiedad': 'En planos o preventa' };
    expect(ok(planos).ok).toBe(false);
    expect(ok({ ...planos, '¿Es cesión de derechos?': 'No' }).ok).toBe(true);
  });
  it('mascotas solo se pregunta si hay renta; IUSI solo en locales y oficinas', () => {
    const mascotasEnVenta = ok({ ...ventaCasa(), 'Si es renta: ¿se permiten mascotas?': 'Sí' });
    if (mascotasEnVenta.ok) expect(mascotasEnVenta.respuestas['Si es renta: ¿se permiten mascotas?']).toBeUndefined();
    const docs = FORM_PROPIETARIO.pasos.flatMap((p) => p.campos).find((c) => c.t === '¿Qué documentos tiene disponibles?')!;
    expect(docs.filtrarOps!({ 'Tipo de propiedad': 'Casa' })).not.toContain('Último recibo de IUSI');
    expect(docs.filtrarOps!({ 'Tipo de propiedad': 'Local u oficina' })).toContain('Último recibo de IUSI');
  });
  it('visitas: existe "Todos los días"; ya no se pregunta por compradores precalificados', () => {
    const campos = FORM_PROPIETARIO.pasos.flatMap((p) => p.campos);
    expect(campos.find((c) => c.t === '¿Qué días se puede visitar?')!.ops).toContain('Todos los días');
    expect(campos.some((c) => c.t.includes('precalificados'))).toBe(false);
    expect(campos.find((c) => c.t === 'Accesibilidad')!.ops).toContain('Acceso para silla de ruedas');
  });
  it('los documentos aceptan PDF, imágenes y Word', () => {
    expect(extensionDocumento('avaluo.PDF')).toBe('pdf');
    expect(extensionDocumento('estudio.docx')).toBe('docx');
    expect(extensionDocumento('virus.exe')).toBeNull();
  });
});

describe('Fase 1 · el motor de Sintonía con los campos nuevos', () => {
  const comprador = casos.compradores[0] as unknown as Respuestas;
  const casa = (extra: Datos) => {
    const v = ok({ ...ventaCasa(), 'Zona o municipio': 'Zona 16', 'Precio que espera': 600000, ...extra });
    if (!v.ok) throw new Error('debía validar: ' + JSON.stringify(v));
    return prepararPropiedad(v.respuestas, 7.7).respuestas as Respuestas;
  };
  it('operación "ambas": al comprador que compra le cuenta el precio de venta', () => {
    const r = evaluar(comprador, casa({ '¿Quiere vender o rentar?': 'Cualquiera de las dos', 'Renta mensual': 4000, '¿La renta incluye mantenimiento?': 'No', '¿Se renta amueblada?': 'Sin amueblar' }), 7.7);
    expect(r).not.toBeNull();
  });
  it('un comprador que renta se mide contra la renta mensual, no contra el precio de venta', () => {
    const quienRenta = { ...comprador, '¿Busca comprar o rentar?': 'Rentar', 'Moneda de su presupuesto': 'Quetzales (Q)', 'Presupuesto mínimo': 2000, 'Presupuesto máximo': 5000 } as unknown as Respuestas;
    const ambas = casa({ '¿Quiere vender o rentar?': 'Cualquiera de las dos', 'Moneda de la renta': 'Quetzales (Q)', 'Renta mensual': 4000, '¿La renta incluye mantenimiento?': 'No', '¿Se renta amueblada?': 'Sin amueblar' });
    const r = evaluar(quienRenta, ambas, 7.7);
    expect(r).not.toBeNull(); // con el precio de venta (US$600,000) habría quedado fuera de presupuesto
    const cara = evaluar(quienRenta, casa({ '¿Quiere vender o rentar?': 'Cualquiera de las dos', 'Renta mensual': 40000, '¿La renta incluye mantenimiento?': 'No', '¿Se renta amueblada?': 'Sin amueblar' }), 7.7);
    expect(cara).toBeNull();
    // si solo se vende, no encaja con quien solo renta
    expect(evaluar(quienRenta, casa({}), 7.7)).toBeNull();
  });
  it('la cuota se convierte con su propia moneda', () => {
    // el comprador acepta hasta US$500 de cuota (= Q3,850)
    const conCuota = (mon: string) => casa({ 'Cuota de mantenimiento mensual': 800, 'Cuota de mantenimiento mensual [moneda]': mon });
    const enQ = evaluar(comprador, conCuota('Quetzales (Q)'), 7.7)!;
    const enUsd = evaluar(comprador, conCuota('Dólares (US$)'), 7.7)!;
    expect(enQ.explicacion).not.toContain('cuota de mantenimiento mayor'); // Q800 < Q3,850
    expect(enUsd.explicacion).toContain('cuota de mantenimiento mayor'); // US$800 = Q6,160 > Q3,850
  });
  it('se renta amueblada equivale a la escala de siempre', () => {
    const q = { ...comprador, '¿Busca comprar o rentar?': 'Rentar', 'Presupuesto mínimo': 1, 'Presupuesto máximo': 20000000, '¿Amueblada?': 'Amueblada' } as unknown as Respuestas;
    const base = { '¿Quiere vender o rentar?': 'Rentar', 'Renta mensual': 5000, 'Moneda de la renta': 'Dólares (US$)', '¿La renta incluye mantenimiento?': 'Sí' };
    const noRentaPrecio = sin(ventaCasa(), 'Precio que espera', 'Precio mínimo que aceptaría', '¿Acepta compradores con crédito bancario?', '¿Aceptaría permuta?', '¿Se entrega amueblada?');
    const rentada = (a: string) => { const v = ok({ ...noRentaPrecio, ...base, '¿Se renta amueblada?': a }); if (!v.ok) throw new Error('inválido'); return v.respuestas as Respuestas; };
    const si = evaluar(q, rentada('Amueblada'), 7.7)!;
    const no = evaluar(q, rentada('Sin amueblar'), 7.7)!;
    expect(si.score).toBeGreaterThan(no.score);
  });
});

describe('Fase 1 · ajustes tras prueba', () => {
  const exclusiva = () => ({ ...ventaCasa(), '¿Cómo quiere publicar su propiedad?': 'Exclusiva INMOBO' });
  it('exclusiva: no pregunta el tipo de servicio y guarda "Servicio integral hasta el cierre"', () => {
    const sinServicio = sin(exclusiva(), '¿Qué tipo de servicio le interesa?');
    const r = ok(sinServicio);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(prepararPropiedad(r.respuestas, 7.7).respuestas['¿Qué tipo de servicio le interesa?']).toBe('Servicio integral hasta el cierre');
    // aunque llegue otra respuesta, se queda la integral
    const otra = ok({ ...exclusiva(), '¿Qué tipo de servicio le interesa?': 'Asesoría parcial' });
    if (otra.ok) expect(prepararPropiedad(otra.respuestas, 7.7).respuestas['¿Qué tipo de servicio le interesa?']).toBe('Servicio integral hasta el cierre');
  });
  it('abierta: el tipo de servicio sigue siendo obligatorio', () => {
    expect(ok(sin(ventaCasa(), '¿Qué tipo de servicio le interesa?')).ok).toBe(false);
  });
  it('si se renta, "¿Se entrega amueblada?" no se pide y se usa "¿Se renta amueblada?"', () => {
    const conRenta = (op: string, amu: string) => ({
      ...sin(ventaCasa(), '¿Se entrega amueblada?'), '¿Quiere vender o rentar?': op, 'Renta mensual': 4000,
      '¿La renta incluye mantenimiento?': 'No', '¿Se renta amueblada?': amu,
    });
    for (const [amu, esperado] of [['Amueblada', 'Sí'], ['Semi amueblada', 'Parcialmente'], ['Sin amueblar', 'No']]) {
      const r = ok(conRenta('Cualquiera de las dos', amu));
      expect(r.ok).toBe(true);
      if (r.ok) expect(prepararPropiedad(r.respuestas, 7.7).respuestas['¿Se entrega amueblada?']).toBe(esperado);
    }
    // aunque el navegador mande la pregunta oculta, manda la de renta
    const r = ok({ ...conRenta('Cualquiera de las dos', 'Amueblada'), '¿Se entrega amueblada?': 'No' });
    if (r.ok) expect(prepararPropiedad(r.respuestas, 7.7).respuestas['¿Se entrega amueblada?']).toBe('Sí');
  });
  it('solo venta: sigue pidiendo "¿Se entrega amueblada?"', () => {
    expect(ok(ventaCasa()).ok).toBe(true);
    expect(ok(sin(ventaCasa(), '¿Se entrega amueblada?')).ok).toBe(false);
  });
});
