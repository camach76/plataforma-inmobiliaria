/**
 * MOTOR DE SINTONÍA — portado de referencia/motor-sintonia.js SIN cambiar la lógica.
 *
 * evaluar(comprador, propiedad) -> null (no encaja) o { score 0-100, tipo, explicacion }.
 * Internamente el tipo sigue siendo 'Match' | 'Casi match' (igual que la referencia);
 * en pantalla se muestra como "Sintonía" y "Casi sintonía" (ver etiquetaTipo).
 * Las casillas múltiples llegan como texto separado por ", ".
 */

export type Valor = string | number | null | undefined;
export type Respuestas = Record<string, Valor> & { _v?: Record<string, Valor> };

export type Resultado = {
  score: number;
  tipo: 'Match' | 'Casi match';
  explicacion: string;
};

export const CONFIG = {
  umbral: 75, // score mínimo para mostrar una sintonía alta
  umbralCasiMatch: 50, // score mínimo para mostrar una casi sintonía
  toleranciaPresupuesto: 0.1, // 10% sobre el máximo todavía es sintonía
  toleranciaCasiMatch: 0.2, // hasta 20% sobre el máximo es casi sintonía
};

export const AMBIENTES = [
  'Estudio / oficina en casa', 'Cuarto de servicio', 'Family room', 'Bodega',
  'Terraza', 'Jardín', 'Piscina', 'Área de BBQ', 'Cuarto de lavandería', 'Walk-in closet',
];

export const GRID = '¿Qué tan importante es cada ambiente?';

/** En pantalla nunca se usa la palabra "match". */
export function etiquetaTipo(tipo: Resultado['tipo']): 'Sintonía' | 'Casi sintonía' {
  return tipo === 'Match' ? 'Sintonía' : 'Casi sintonía';
}

export function evaluar(c: Respuestas, p: Respuestas, tipoCambio: number): Resultado | null {
  const casi: string[] = [];
  const cumple: string[] = [];
  const noCumple: string[] = [];
  const tc = tipoCambio;

  // Operación
  const opC = v(c, '¿Busca comprar o rentar?');
  const opP = v(p, '¿Quiere vender o rentar?');
  const compraC = opC !== 'Rentar';
  const rentaC = opC !== 'Comprar';
  const ventaP = opP !== 'Rentar';
  const rentaP = opP !== 'Vender';
  if (!((compraC && ventaP) || (rentaC && rentaP))) return null;
  const esRenta = !(compraC && ventaP);

  // Tipo
  const tipoP = v(p, 'Tipo de propiedad');
  const tiposC = lista(c, '¿Qué tipo de propiedad busca?');
  if (tiposC.length && tiposC.indexOf(String(tipoP)) < 0) return null;

  // Zona
  const zonaP = v(p, 'Zona o municipio');
  if (lista(c, '¿Hay zonas que descarta por completo?').indexOf(String(zonaP)) >= 0) return null;
  const zonasC = lista(c, '¿En qué zonas o municipios sí buscaría?');
  if (zonasC.length && zonasC.indexOf(String(zonaP)) < 0) return null;
  cumple.push(String(zonaP));

  // Presupuesto (todo se compara en quetzales)
  const monC = v(c, 'Moneda de su presupuesto');
  const minC = aQ(num(c, 'Presupuesto mínimo'), monC, tc);
  const maxC = aQ(num(c, 'Presupuesto máximo'), monC, tc);
  // Si se evalúa como renta y el propietario dio una renta mensual (propiedades de la Fase 1), esa es la que cuenta.
  // Los anuncios del Radar y los datos anteriores traen un solo "Precio que espera".
  const rentaMensual = esRenta ? num(p, 'Renta mensual') : null;
  const precioP = rentaMensual != null
    ? aQ(rentaMensual, v(p, 'Moneda de la renta') || v(p, 'Moneda'), tc)
    : aQ(num(p, 'Precio que espera'), v(p, 'Moneda'), tc);
  if (maxC && precioP) {
    if (precioP > maxC * (1 + CONFIG.toleranciaCasiMatch)) return null;
    if (precioP > maxC * (1 + CONFIG.toleranciaPresupuesto)) {
      casi.push('precio ' + Math.round((precioP / maxC - 1) * 100) + '% sobre su máximo');
    }
  }

  // Dormitorios y parqueos
  const checks: [string, string, string][] = [
    ['Dormitorios (mínimo)', 'Dormitorios', 'dormitorios'],
    ['Parqueos (mínimo)', 'Parqueos', 'parqueos'],
  ];
  for (let i = 0; i < checks.length; i++) {
    const pide = num(c, checks[i][0]);
    const tiene = num(p, checks[i][1]);
    if (pide == null || tiene == null) continue;
    if (tiene >= pide) cumple.push(tiene + ' ' + checks[i][2]);
    else if (tiene === pide - 1) casi.push('tiene ' + tiene + ' ' + checks[i][2] + ', pidió ' + pide);
    else return null;
  }

  // Estado
  let estadoP = String(v(p, 'Estado de la propiedad'));
  if (estadoP === 'Necesita remodelación') estadoP = 'Para remodelar';
  const estadosC = lista(c, '¿En qué estado aceptaría la propiedad?');
  if (estadosC.length && estadoP && estadosC.indexOf(estadoP) < 0) return null;

  // Seguridad
  const segC = v(c, '¿Qué tipo de ubicación busca?');
  const segP = v(p, 'Seguridad');
  if (segC === 'Condominio cerrado con garita' && segP !== segC) return null;
  if (segC === 'Residencial con garita' && segP === 'Calle abierta') return null;
  if (segP && segP !== 'Calle abierta') cumple.push('garita');

  // Forma de pago
  const pagoC = v(c, '¿Cómo pagaría la propiedad?');
  if (!esRenta && pagoC && pagoC !== 'Contado' && v(p, '¿Acepta compradores con crédito bancario?') === 'No') return null;

  // Ambientes indispensables y deseables
  const ambP = lista(p, '¿Qué ambientes tiene?');
  const deseables: string[] = [];
  for (let a = 0; a < AMBIENTES.length; a++) {
    const amb = AMBIENTES[a];
    const imp = v(c, GRID + ' [' + amb + ']');
    if (imp === 'Indispensable') {
      if (ambP.indexOf(amb) < 0) return null;
      cumple.push(amb.toLowerCase());
    } else if (imp === 'Deseable') {
      deseables.push(amb);
    }
  }

  // Accesibilidad
  if (v(c, '¿Alguien en la familia necesita accesibilidad (sin gradas, elevador)?') === 'Sí') {
    if (!lista(p, 'Accesibilidad').length) return null;
    cumple.push('accesible');
  }

  // Mascotas (solo renta)
  const mascota = String(v(c, '¿Tiene mascotas? ¿De qué tipo y tamaño?')).trim();
  if (esRenta && mascota && !/^no\b/i.test(mascota) && v(p, 'Si es renta: ¿se permiten mascotas?') === 'No') return null;

  if (casi.length > 1) return null;

  /* ---------- Puntos (se normalizan a 100 con los criterios evaluables) ---------- */
  let gan = 0;
  let pos = 0;
  const sumar = (g: number, max: number) => {
    gan += Math.max(0, g);
    pos += max;
  };

  // Ambientes deseables (15)
  if (deseables.length) {
    const tiene = deseables.filter((x) => ambP.indexOf(x) >= 0);
    const falta = deseables.filter((x) => ambP.indexOf(x) < 0);
    sumar(5 + (10 * tiene.length) / deseables.length, 15);
    if (tiene.length) cumple.push(tiene.join(', ').toLowerCase());
    if (falta.length) noCumple.push('sin ' + falta.join(', ').toLowerCase() + ' (deseable)');
  }

  // Precio (15)
  if (maxC && precioP) {
    const piso = minC || 0;
    const rango = Math.max(1, maxC - piso);
    let ptsPrecio: number;
    if (precioP <= piso) ptsPrecio = 15;
    else if (precioP <= maxC) ptsPrecio = 15 - (5 * (precioP - piso)) / rango;
    else ptsPrecio = 5 * (1 - (precioP - maxC) / (maxC * CONFIG.toleranciaPresupuesto));
    sumar(ptsPrecio, 15);
    const pct = Math.round((precioP / maxC - 1) * 100);
    if (pct <= 0) cumple.push('precio ' + -pct + '% bajo su máximo');
    else if (!casi.length || casi[0].indexOf('precio') < 0) noCumple.push('precio ' + pct + '% sobre su máximo');
  }

  // Seguridad y amenidades (15)
  const amC = lista(c, '¿Qué amenidades le gustaría que tuviera el condominio?');
  const amP = lista(p, 'Amenidades del condominio');
  let ptsSeg = 7;
  if (amC.length) {
    const amTiene = amC.filter((x) => amP.indexOf(x) >= 0);
    ptsSeg += (8 * amTiene.length) / amC.length;
    if (amTiene.length < amC.length) {
      noCumple.push('sin ' + amC.filter((x) => amP.indexOf(x) < 0).join(', ').toLowerCase());
    }
  } else {
    ptsSeg += 8;
  }
  const cuotaMax = aQ(num(c, 'Cuota de mantenimiento mensual máxima que aceptaría'), monC, tc);
  const cuotaP = aQ(num(p, 'Cuota de mantenimiento mensual'), v(p, 'Cuota de mantenimiento mensual [moneda]') || v(p, 'Moneda'), tc);
  if (cuotaMax && cuotaP && cuotaP > cuotaMax) {
    ptsSeg -= 4;
    noCumple.push('cuota de mantenimiento mayor a la que acepta');
  }
  sumar(ptsSeg, 15);

  // Amueblada (5)
  const amuC = v(c, '¿Amueblada?');
  // En renta se usa "¿Se renta amueblada?" (Amueblada / Semi amueblada / Sin amueblar) con la escala de la venta
  const amuRenta = esRenta ? ({ 'Amueblada': 'Sí', 'Semi amueblada': 'Parcialmente', 'Sin amueblar': 'No' } as Record<string, string>)[String(v(p, '¿Se renta amueblada?'))] : undefined;
  const amuP = amuRenta ?? v(p, '¿Se entrega amueblada?');
  if (amuP && (amuC === 'Amueblada' || amuC === 'Sin amueblar')) {
    const quiere = amuC === 'Amueblada';
    const pts = amuP === 'Parcialmente' ? 2.5 : (amuP === 'Sí') === quiere ? 5 : 0;
    sumar(pts, 5);
    if (pts === 5) cumple.push(quiere ? 'amueblada' : 'sin amueblar');
    else noCumple.push(quiere ? 'no está amueblada del todo' : 'se entrega amueblada');
  }

  // Vista, luz y privacidad (10)
  const pares: [string, string, string][] = [
    ['Vista', 'Vista', 'vista'],
    ['Iluminación natural', 'Iluminación natural', 'luz natural'],
    ['Privacidad (no colindar con vecinos)', 'Privacidad', 'privacidad'],
  ];
  let peso = 0;
  let acum = 0;
  pares.forEach((x) => {
    const b = num(c, x[0]);
    const o = num(p, x[1]);
    if (!b || !o) return;
    peso += b;
    acum += b * Math.min(1, o / b);
    if (b >= 4 && o < b - 1) noCumple.push('menos ' + x[2] + ' de la que busca');
  });
  if (peso) sumar((10 * acum) / peso, 10);

  // Tamaño y niveles (10)
  const tam: [string, string, number, string][] = [
    ['Metros cuadrados de construcción que busca (aproximado)', 'Metros cuadrados de construcción', 3, 'm² de construcción'],
    ['Metros cuadrados de terreno que busca (aproximado)', 'Metros cuadrados de terreno', 2, 'm² de terreno'],
    ['Baños completos (mínimo)', 'Baños completos', 3, 'baños'],
  ];
  tam.forEach((x) => {
    const b = num(c, x[0]);
    const o = num(p, x[1]);
    if (!b || o == null) return;
    sumar(x[2] * Math.min(1, o / b), x[2]);
    if (o < b * 0.9) noCumple.push(o + ' ' + x[3] + ' (pidió ' + b + ')');
  });
  const nivC = v(c, 'Niveles');
  const nivP = num(p, 'Niveles');
  if (nivP != null && nivC === 'Una sola planta') {
    sumar(nivP <= 1 ? 2 : 0, 2);
    if (nivP > 1) noCumple.push('tiene ' + nivP + ' niveles, prefiere una planta');
  } else if (nivP != null && nivC === 'Dos o más niveles') {
    sumar(nivP >= 2 ? 2 : 0, 2);
  }

  const score = pos ? Math.round((100 * gan) / pos) : 0;
  const partes = ['Cumple: ' + cumple.join(', ') + '.'];
  if (casi.length) partes.push('Casi: ' + casi.join('; ') + '.');
  if (noCumple.length) partes.push('No cumple: ' + noCumple.join('; ') + '.');

  return {
    score,
    tipo: casi.length ? 'Casi match' : 'Match',
    explicacion: partes.join(' '),
  };
}

/* ---------- Utilidades ---------- */

export function v(r: Respuestas, t: string): Valor {
  const x = r._v ? r._v[t] : r[t];
  return x === undefined || x === null ? '' : x;
}

export function lista(r: Respuestas, t: string): string[] {
  const s = String(v(r, t)).trim();
  return s ? s.split(/\s*,\s*/) : [];
}

export function num(r: Respuestas, t: string): number | null {
  const x = v(r, t);
  if (typeof x === 'number') return x;
  const s = String(x).replace(/[^0-9.]/g, '');
  return s === '' ? null : Number(s);
}

export function aQ(monto: number | null, moneda: Valor, tc: number): number | null {
  if (monto == null) return null;
  return /US/.test(String(moneda)) ? monto * tc : monto;
}

export function formato(n: number): string {
  return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export function simbolo(moneda: Valor): 'US$' | 'Q' {
  return /US/.test(String(moneda)) ? 'US$' : 'Q';
}

export function textoPresupuesto(c: Respuestas): string {
  const s = simbolo(v(c, 'Moneda de su presupuesto'));
  const min = num(c, 'Presupuesto mínimo');
  const max = num(c, 'Presupuesto máximo');
  return (
    v(c, '¿Busca comprar o rentar?') + ' ' +
    String(v(c, '¿Qué tipo de propiedad busca?')).toLowerCase() + ', ' +
    (min != null ? s + formato(min) + ' a ' : 'hasta ') + (max != null ? s + formato(max) : '')
  );
}
