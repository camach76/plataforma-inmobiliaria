/**
 * MOTOR DE SINTONÍA — referencia (JavaScript plano, probado)
 *
 * Portar a TypeScript en lib/sintonia/ SIN cambiar la lógica.
 * Entrada: dos objetos de respuestas { "Pregunta exacta": valor }.
 *   m_evaluar(comprador, propiedad) -> null (no encaja) o
 *   { score: 0-100, tipo: 'Match' | 'Casi match', explicacion: string }
 * En la interfaz: 'Match' se muestra como "Sintonía" y 'Casi match' como "Casi sintonía".
 * Las respuestas de casillas múltiples llegan como texto separado por ", ".
 * Los valores se leen con m_v(r, t), que acepta r._v[t] o r[t].
 *
 * Casos de prueba que deben dar lo mismo después de portar (datos en casos-de-prueba.json):
 *   Andrea  vs Casa Carretera a El Salvador US$595k  -> 87 Match
 *   Andrea  vs Casa Zona 16 US$690k (2 parqueos)     -> 62 Casi match
 *   Roberto vs Apartamento Zona 14 renta Q15,500     -> 76 Match
 *   Castillo vs Casa Fraijanes Q3.2M                 -> 85 Match
 */

var MATCH_CONFIG = {
  umbral: 75,                    // score mínimo para mostrar un match
  umbralCasiMatch: 50,           // score mínimo para mostrar un casi match
  toleranciaPresupuesto: 0.10,   // 10% sobre el máximo todavía es match
  toleranciaCasiMatch: 0.20,     // hasta 20% sobre el máximo es casi match
  tipoCambio: 7.7,               // quetzales por dólar — ajústelo
  hojaComprador: 'Encuentre su propiedad ideal (respuestas)',
  hojaPropietario: 'Venda o rente su propiedad (respuestas)',
  formComprador: 'Encuentre su propiedad ideal',
  formPropietario: 'Venda o rente su propiedad',
  hojaMatches: 'Matches inmobiliarios'
};

var M_AMBIENTES = ['Estudio / oficina en casa', 'Cuarto de servicio', 'Family room', 'Bodega',
  'Terraza', 'Jardín', 'Piscina', 'Área de BBQ', 'Cuarto de lavandería', 'Walk-in closet'];

var M_GRID = '¿Qué tan importante es cada ambiente?';

function m_evaluar(c, p) {
  var falla = [], casi = [], cumple = [], noCumple = [];
  var tc = MATCH_CONFIG.tipoCambio;

  // Operación
  var opC = m_v(c, '¿Busca comprar o rentar?'), opP = m_v(p, '¿Quiere vender o rentar?');
  var compraC = opC !== 'Rentar', rentaC = opC !== 'Comprar';
  var ventaP = opP !== 'Rentar', rentaP = opP !== 'Vender';
  if (!((compraC && ventaP) || (rentaC && rentaP))) return null;
  var esRenta = !(compraC && ventaP);

  // Tipo
  var tipoP = m_v(p, 'Tipo de propiedad');
  var tiposC = m_lista(c, '¿Qué tipo de propiedad busca?');
  if (tiposC.length && tiposC.indexOf(tipoP) < 0) return null;

  // Zona
  var zonaP = m_v(p, 'Zona o municipio');
  if (m_lista(c, '¿Hay zonas que descarta por completo?').indexOf(zonaP) >= 0) return null;
  var zonasC = m_lista(c, '¿En qué zonas o municipios sí buscaría?');
  if (zonasC.length && zonasC.indexOf(zonaP) < 0) return null;
  cumple.push(zonaP);

  // Presupuesto (todo se compara en quetzales)
  var monC = m_v(c, 'Moneda de su presupuesto');
  var minC = m_aQ(m_num(c, 'Presupuesto mínimo'), monC, tc);
  var maxC = m_aQ(m_num(c, 'Presupuesto máximo'), monC, tc);
  var precioP = m_aQ(m_num(p, 'Precio que espera'), m_v(p, 'Moneda'), tc);
  if (maxC && precioP) {
    if (precioP > maxC * (1 + MATCH_CONFIG.toleranciaCasiMatch)) return null;
    if (precioP > maxC * (1 + MATCH_CONFIG.toleranciaPresupuesto)) {
      casi.push('precio ' + Math.round((precioP / maxC - 1) * 100) + '% sobre su máximo');
    }
  }

  // Dormitorios y parqueos
  var checks = [['Dormitorios (mínimo)', 'Dormitorios', 'dormitorios'],
                ['Parqueos (mínimo)', 'Parqueos', 'parqueos']];
  for (var i = 0; i < checks.length; i++) {
    var pide = m_num(c, checks[i][0]), tiene = m_num(p, checks[i][1]);
    if (pide == null || tiene == null) continue;
    if (tiene >= pide) cumple.push(tiene + ' ' + checks[i][2]);
    else if (tiene === pide - 1) casi.push('tiene ' + tiene + ' ' + checks[i][2] + ', pidió ' + pide);
    else return null;
  }

  // Estado
  var estadoP = m_v(p, 'Estado de la propiedad');
  if (estadoP === 'Necesita remodelación') estadoP = 'Para remodelar';
  var estadosC = m_lista(c, '¿En qué estado aceptaría la propiedad?');
  if (estadosC.length && estadoP && estadosC.indexOf(estadoP) < 0) return null;

  // Seguridad
  var segC = m_v(c, '¿Qué tipo de ubicación busca?'), segP = m_v(p, 'Seguridad');
  if (segC === 'Condominio cerrado con garita' && segP !== segC) return null;
  if (segC === 'Residencial con garita' && segP === 'Calle abierta') return null;
  if (segP && segP !== 'Calle abierta') cumple.push('garita');

  // Forma de pago
  var pagoC = m_v(c, '¿Cómo pagaría la propiedad?');
  if (!esRenta && pagoC && pagoC !== 'Contado' &&
      m_v(p, '¿Acepta compradores con crédito bancario?') === 'No') return null;

  // Ambientes indispensables y deseables
  var ambP = m_lista(p, '¿Qué ambientes tiene?');
  var deseables = [];
  for (var a = 0; a < M_AMBIENTES.length; a++) {
    var amb = M_AMBIENTES[a];
    var imp = m_v(c, M_GRID + ' [' + amb + ']');
    if (imp === 'Indispensable') {
      if (ambP.indexOf(amb) < 0) return null;
      cumple.push(amb.toLowerCase());
    } else if (imp === 'Deseable') {
      deseables.push(amb);
    }
  }

  // Accesibilidad
  if (m_v(c, '¿Alguien en la familia necesita accesibilidad (sin gradas, elevador)?') === 'Sí') {
    if (!m_lista(p, 'Accesibilidad').length) return null;
    cumple.push('accesible');
  }

  // Mascotas (solo renta)
  var mascota = String(m_v(c, '¿Tiene mascotas? ¿De qué tipo y tamaño?')).trim();
  if (esRenta && mascota && !/^no\b/i.test(mascota) &&
      m_v(p, 'Si es renta: ¿se permiten mascotas?') === 'No') return null;

  if (casi.length > 1) return null;

  /* ---------- Puntos (se normalizan a 100 con los criterios evaluables) ---------- */
  var gan = 0, pos = 0;
  function sumar(g, max) { gan += Math.max(0, g); pos += max; }

  // Ambientes deseables (15)
  if (deseables.length) {
    var tiene = deseables.filter(function (x) { return ambP.indexOf(x) >= 0; });
    var falta = deseables.filter(function (x) { return ambP.indexOf(x) < 0; });
    sumar(5 + 10 * tiene.length / deseables.length, 15);
    if (tiene.length) cumple.push(tiene.join(', ').toLowerCase());
    if (falta.length) noCumple.push('sin ' + falta.join(', ').toLowerCase() + ' (deseable)');
  }

  // Precio (15)
  if (maxC && precioP) {
    var piso = minC || 0, rango = Math.max(1, maxC - piso), ptsPrecio;
    if (precioP <= piso) ptsPrecio = 15;
    else if (precioP <= maxC) ptsPrecio = 15 - 5 * (precioP - piso) / rango;
    else ptsPrecio = 5 * (1 - (precioP - maxC) / (maxC * MATCH_CONFIG.toleranciaPresupuesto));
    sumar(ptsPrecio, 15);
    var pct = Math.round((precioP / maxC - 1) * 100);
    if (pct <= 0) cumple.push('precio ' + (-pct) + '% bajo su máximo');
    else if (!casi.length || casi[0].indexOf('precio') < 0) noCumple.push('precio ' + pct + '% sobre su máximo');
  }

  // Seguridad y amenidades (15)
  var amC = m_lista(c, '¿Qué amenidades le gustaría que tuviera el condominio?');
  var amP = m_lista(p, 'Amenidades del condominio');
  var ptsSeg = 7;
  if (amC.length) {
    var amTiene = amC.filter(function (x) { return amP.indexOf(x) >= 0; });
    ptsSeg += 8 * amTiene.length / amC.length;
    if (amTiene.length < amC.length) {
      noCumple.push('sin ' + amC.filter(function (x) { return amP.indexOf(x) < 0; })
        .join(', ').toLowerCase());
    }
  } else {
    ptsSeg += 8;
  }
  var cuotaMax = m_aQ(m_num(c, 'Cuota de mantenimiento mensual máxima que aceptaría'), monC, tc);
  var cuotaP = m_aQ(m_num(p, 'Cuota de mantenimiento mensual'), m_v(p, 'Moneda'), tc);
  if (cuotaMax && cuotaP && cuotaP > cuotaMax) {
    ptsSeg -= 4;
    noCumple.push('cuota de mantenimiento mayor a la que acepta');
  }
  sumar(ptsSeg, 15);

  // Amueblada (5)
  var amuC = m_v(c, '¿Amueblada?'), amuP = m_v(p, '¿Se entrega amueblada?');
  if (amuP && (amuC === 'Amueblada' || amuC === 'Sin amueblar')) {
    var quiere = amuC === 'Amueblada';
    var pts = amuP === 'Parcialmente' ? 2.5 : ((amuP === 'Sí') === quiere ? 5 : 0);
    sumar(pts, 5);
    if (pts === 5) cumple.push(quiere ? 'amueblada' : 'sin amueblar');
    else noCumple.push(quiere ? 'no está amueblada del todo' : 'se entrega amueblada');
  }

  // Vista, luz y privacidad (10)
  var pares = [['Vista', 'Vista', 'vista'],
               ['Iluminación natural', 'Iluminación natural', 'luz natural'],
               ['Privacidad (no colindar con vecinos)', 'Privacidad', 'privacidad']];
  var peso = 0, acum = 0;
  pares.forEach(function (x) {
    var b = m_num(c, x[0]), o = m_num(p, x[1]);
    if (!b || !o) return;
    peso += b;
    acum += b * Math.min(1, o / b);
    if (b >= 4 && o < b - 1) noCumple.push('menos ' + x[2] + ' de la que busca');
  });
  if (peso) sumar(10 * acum / peso, 10);

  // Tamaño y niveles (10)
  var tam = [['Metros cuadrados de construcción que busca (aproximado)', 'Metros cuadrados de construcción', 3, 'm² de construcción'],
             ['Metros cuadrados de terreno que busca (aproximado)', 'Metros cuadrados de terreno', 2, 'm² de terreno'],
             ['Baños completos (mínimo)', 'Baños completos', 3, 'baños']];
  tam.forEach(function (x) {
    var b = m_num(c, x[0]), o = m_num(p, x[1]);
    if (!b || o == null) return;
    sumar(x[2] * Math.min(1, o / b), x[2]);
    if (o < b * 0.9) noCumple.push(o + ' ' + x[3] + ' (pidió ' + b + ')');
  });
  var nivC = m_v(c, 'Niveles'), nivP = m_num(p, 'Niveles');
  if (nivP != null && nivC === 'Una sola planta') {
    sumar(nivP <= 1 ? 2 : 0, 2);
    if (nivP > 1) noCumple.push('tiene ' + nivP + ' niveles, prefiere una planta');
  } else if (nivP != null && nivC === 'Dos o más niveles') {
    sumar(nivP >= 2 ? 2 : 0, 2);
  }

  var score = pos ? Math.round(100 * gan / pos) : 0;
  var partes = ['Cumple: ' + cumple.join(', ') + '.'];
  if (casi.length) partes.push('Casi: ' + casi.join('; ') + '.');
  if (noCumple.length) partes.push('No cumple: ' + noCumple.join('; ') + '.');

  return {
    score: score,
    tipo: casi.length ? 'Casi match' : 'Match',
    explicacion: partes.join(' ')
  };
}

function m_v(r, t) {
  var x = r._v ? r._v[t] : r[t];
  return x === undefined || x === null ? '' : x;
}

function m_lista(r, t) {
  var s = String(m_v(r, t)).trim();
  return s ? s.split(/\s*,\s*/) : [];
}

function m_num(r, t) {
  var x = m_v(r, t);
  if (typeof x === 'number') return x;
  var s = String(x).replace(/[^0-9.]/g, '');
  return s === '' ? null : Number(s);
}

function m_aQ(monto, moneda, tc) {
  if (monto == null) return null;
  return /US/.test(String(moneda)) ? monto * tc : monto;
}

function m_formato(n) {
  return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

function m_simbolo(moneda) {
  return /US/.test(String(moneda)) ? 'US$' : 'Q';
}

function m_textoPresupuesto(c) {
  var s = m_simbolo(m_v(c, 'Moneda de su presupuesto'));
  var min = m_num(c, 'Presupuesto mínimo'), max = m_num(c, 'Presupuesto máximo');
  return m_v(c, '¿Busca comprar o rentar?') + ' ' +
    String(m_v(c, '¿Qué tipo de propiedad busca?')).toLowerCase() + ', ' +
    (min != null ? s + m_formato(min) + ' a ' : 'hasta ') + (max != null ? s + m_formato(max) : '');
}
