/**
 * PLATAFORMA INMOBILIARIA — servidor
 *
 * Sirve tres páginas desde el mismo link:
 *   (link)                 -> Catálogo público de propiedades
 *   (link)?v=panel         -> Panel interno (pide la clave)
 *   (link)?v=subir&id=...  -> Página para que el propietario suba sus fotos
 *
 * Necesita en el mismo proyecto: Código.gs (formularios), Matches.gs (motor
 * de Sintonía) y App.html (la página).
 *
 * Instalación: ejecute instalarPlataforma() una vez y luego
 * Implementar > Nueva implementación > Aplicación web.
 */

var APP = {
  marca: 'CONSULT-US',
  lema: 'Propiedades de alto valor en Guatemala',
  whatsappEmpresa: '50200000000',  // número de WhatsApp del equipo, con 502 y sin espacios
  correoAvisos: '',                // correo del equipo para avisos de nuevos registros (opcional)
  comision: 0.05,                  // 5% según la propuesta
  maxFotos: 30
};

var ESTADOS_PROPIEDAD = ['Publicada', 'Pausada', 'Vendida', 'Rentada', 'Retirada'];
var ESTADOS_COMPRADOR = ['Activo', 'En negociación', 'Compró / rentó', 'Inactivo'];

/* ------------------------------------------------------------------ */
/* Páginas                                                             */
/* ------------------------------------------------------------------ */

function doGet(e) {
  var p = (e && e.parameter) || {};
  var t = HtmlService.createTemplateFromFile('App');
  t.inicial = JSON.stringify({
    vista: p.v || 'catalogo',
    id: p.id || '',
    urlApp: ScriptApp.getService().getUrl(),
    marca: APP.marca,
    lema: APP.lema,
    whatsapp: APP.whatsappEmpresa
  });
  return t.evaluate()
    .setTitle(APP.marca + ' · Propiedades')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/* ------------------------------------------------------------------ */
/* API pública                                                         */
/* ------------------------------------------------------------------ */

function apiCatalogo() {
  var props = w_propiedades();
  var compradores = w_compradores();
  var publicas = props.filter(function (p) { return p.estado === 'Publicada' && !p.privado; });
  return {
    urlFormComprador: w_urlForm(MATCH_CONFIG.formComprador),
    urlFormPropietario: w_urlForm(MATCH_CONFIG.formPropietario),
    propiedades: publicas.map(function (p) {
      var alta = 0;
      compradores.forEach(function (c) {
        if (c.estado === 'Activo' || c.estado === 'En negociación') {
          var r = m_evaluar(c._reg, p._reg);
          if (r && r.tipo === 'Match' && r.score >= MATCH_CONFIG.umbral) alta++;
        }
      });
      var o = w_publica(p);
      o.demanda = alta;
      return o;
    })
  };
}

function apiInfoSubida(id) {
  var p = w_buscarPropiedad(id);
  if (!p) throw new Error('No encontramos esta propiedad. Revise el link que le enviamos.');
  return { id: p.id, tipo: p.tipo, zona: p.zona, propietario: p.propietario.split(' ')[0],
    fotos: p.fotos.length, max: APP.maxFotos };
}

function apiSubirFoto(id, base64) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var p = w_buscarPropiedad(id);
    if (!p) throw new Error('Propiedad no encontrada.');
    var carpeta = w_carpetaPropiedad(id);
    var total = 0, it = carpeta.getFiles();
    while (it.hasNext()) { it.next(); total++; }
    if (total >= APP.maxFotos) throw new Error('Ya tiene el máximo de ' + APP.maxFotos + ' fotos.');
    var nombre = ('0' + (total + 1)).slice(-2) + '.jpg';
    var blob = Utilities.newBlob(Utilities.base64Decode(base64), 'image/jpeg', nombre);
    var f = carpeta.createFile(blob);
    try { f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (err) {}
    CacheService.getScriptCache().remove('fotos');
    return { total: total + 1 };
  } finally {
    lock.releaseLock();
  }
}

/* ------------------------------------------------------------------ */
/* Registro desde los formularios de la página                          */
/* ------------------------------------------------------------------ */

function apiRegistrarComprador(resp) {
  w_validar(resp);
  var reg = w_agregarRespuesta(MATCH_CONFIG.hojaComprador, resp);
  var res = [];
  w_propiedades().forEach(function (p) {
    if (p.estado !== 'Publicada' || p.privado) return;
    var r = m_evaluar(reg, p._reg);
    if (!r) return;
    if (r.tipo === 'Match' ? r.score < 60 : r.score < MATCH_CONFIG.umbralCasiMatch) return;
    res.push({ score: r.score, tipo: r.tipo === 'Match' ? 'Sintonía' : 'Casi',
      explicacion: r.explicacion, propiedad: w_publica(p) });
  });
  res.sort(function (a, b) { return b.score - a.score; });
  w_avisarEquipo('Nuevo comprador: ' + m_v(reg, 'Nombre completo'),
    m_v(reg, 'Nombre completo') + ' (' + m_v(reg, 'Número de WhatsApp') + ') busca: ' +
    m_textoPresupuesto(reg) + '. Opciones en sintonía: ' + res.length);
  return {
    nombre: String(m_v(reg, 'Nombre completo')).split(' ')[0],
    resumen: m_textoPresupuesto(reg),
    sintonias: res.slice(0, 6)
  };
}

function apiRegistrarPropietario(resp) {
  w_validar(resp);
  var reg = w_agregarRespuesta(MATCH_CONFIG.hojaPropietario, resp);
  var p = w_armarPropiedad(reg, {}, {});
  var interesados = 0;
  w_compradores().forEach(function (c) {
    if (c.estado !== 'Activo' && c.estado !== 'En negociación') return;
    var r = m_evaluar(c._reg, reg);
    if (r && r.tipo === 'Match' && r.score >= MATCH_CONFIG.umbral) interesados++;
  });
  var url = ScriptApp.getService().getUrl();
  var link = url ? url + '?v=subir&id=' + p.id : '';
  w_avisarEquipo('Nueva propiedad: ' + p.tipo + ' en ' + p.zona,
    p.propietario + ' (' + p.telefono + ') registró ' + p.tipo + ' en ' + p.zona + ', ' +
    p.moneda + ' ' + p.precio + '. Compradores en sintonía: ' + interesados + '. Link de fotos: ' + link);
  return { id: p.id, nombre: p.propietario.split(' ')[0], interesados: interesados,
    privado: p.privado, linkFotos: link };
}

function w_validar(resp) {
  if (!resp || typeof resp !== 'object') throw new Error('Formulario vacío.');
  if (!String(resp['Nombre completo'] || '').trim()) throw new Error('Falta el nombre.');
  if (String(resp['Número de WhatsApp'] || '').replace(/\D/g, '').length < 8) {
    throw new Error('Revise el número de WhatsApp.');
  }
  if (Object.keys(resp).length > 120) throw new Error('Formulario no válido.');
}

function w_agregarRespuesta(nombreHoja, resp) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var hoja = m_hojaRespuestas(nombreHoja);
    var n = hoja.getLastColumn();
    var enc = hoja.getRange(1, 1, 1, n).getValues()[0].map(function (h) { return String(h).trim(); });
    var fila = enc.map(function (h, j) {
      if (j === 0) return new Date();
      var v = resp[h];
      if (v == null || v === '') return '';
      if (typeof v === 'number') return isFinite(v) ? v : '';
      if (Object.prototype.toString.call(v) === '[object Array]') v = v.join(', ');
      v = String(v).slice(0, 2000);
      return /^[=+\-@]/.test(v) ? "'" + v : v;
    });
    hoja.appendRow(fila);
    return w_leerFila(hoja, hoja.getLastRow());
  } finally {
    lock.releaseLock();
  }
}

/* ------------------------------------------------------------------ */
/* API del panel (protegida con clave)                                  */
/* ------------------------------------------------------------------ */

function apiPanel(clave) {
  w_verificar(clave);
  var props = w_propiedades();
  var compradores = w_compradores();
  var url = ScriptApp.getService().getUrl();
  var sintonias = [];

  var activasProp = props.filter(function (p) {
    return ['Vendida', 'Rentada', 'Retirada'].indexOf(p.estado) < 0;
  });

  compradores.forEach(function (c) {
    c.sintonias = [];
    if (c.estado !== 'Activo' && c.estado !== 'En negociación') return;
    activasProp.forEach(function (p) {
      var r = m_evaluar(c._reg, p._reg);
      if (!r) return;
      if (r.tipo === 'Match' && r.score < MATCH_CONFIG.umbral) return;
      if (r.tipo === 'Casi match' && r.score < MATCH_CONFIG.umbralCasiMatch) return;
      var s = { comprador: c.tel, propiedad: p.id, score: r.score,
        tipo: r.tipo === 'Match' ? 'Sintonía' : 'Casi', explicacion: r.explicacion };
      c.sintonias.push(s);
      sintonias.push(s);
    });
    c.sintonias.sort(function (a, b) { return b.score - a.score; });
  });

  return {
    urlApp: url,
    urlFormComprador: w_urlForm(MATCH_CONFIG.formComprador),
    urlFormPropietario: w_urlForm(MATCH_CONFIG.formPropietario),
    tipoCambio: MATCH_CONFIG.tipoCambio,
    comision: APP.comision,
    estadosPropiedad: ESTADOS_PROPIEDAD,
    estadosComprador: ESTADOS_COMPRADOR,
    propiedades: props.map(function (p) {
      var o = w_publica(p);
      o.propietario = p.propietario;
      o.telefono = p.telefono;
      o.correo = p.correo;
      o.servicio = p.servicio;
      o.direccion = p.direccion;
      o.precioMinimo = p.precioMinimo;
      o.estadoFecha = p.estadoFecha;
      o.linkFotos = url ? url + '?v=subir&id=' + p.id : '';
      return o;
    }),
    compradores: compradores.map(function (c) {
      var o = {};
      for (var k in c) if (k !== '_reg') o[k] = c[k];
      return o;
    }),
    sintonias: sintonias
  };
}

function apiEstadoPropiedad(clave, id, estado) {
  w_verificar(clave);
  if (ESTADOS_PROPIEDAD.indexOf(estado) < 0) throw new Error('Estado no válido');
  w_guardarEstado('est_' + id, estado);
  return true;
}

function apiEstadoComprador(clave, tel, estado) {
  w_verificar(clave);
  if (ESTADOS_COMPRADOR.indexOf(estado) < 0) throw new Error('Estado no válido');
  w_guardarEstado('cmp_' + tel, estado);
  return true;
}

/* ------------------------------------------------------------------ */
/* Instalación y avisos automáticos                                     */
/* ------------------------------------------------------------------ */

function instalarPlataforma() {
  var props = PropertiesService.getScriptProperties();
  if (!props.getProperty('clavePanel')) {
    props.setProperty('clavePanel', Utilities.getUuid().replace(/-/g, '').slice(0, 8));
  }
  w_carpetaRaiz();

  ScriptApp.getProjectTriggers().forEach(function (t) {
    var f = t.getHandlerFunction();
    if (f === 'w_alNuevoPropietario' || f === 'w_alNuevoComprador') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('w_alNuevoPropietario')
    .forSpreadsheet(m_abrir(MATCH_CONFIG.hojaPropietario)).onFormSubmit().create();
  ScriptApp.newTrigger('w_alNuevoComprador')
    .forSpreadsheet(m_abrir(MATCH_CONFIG.hojaComprador)).onFormSubmit().create();

  Logger.log('Plataforma instalada.');
  Logger.log('CLAVE DEL PANEL: ' + props.getProperty('clavePanel') + '  (guárdela)');
  Logger.log('Siguiente paso: Implementar > Nueva implementación > Aplicación web.');
}

function verClavePanel() {
  Logger.log('Clave del panel: ' + PropertiesService.getScriptProperties().getProperty('clavePanel'));
}

function w_alNuevoPropietario(e) {
  var hoja = e.range.getSheet();
  var reg = w_leerFila(hoja, e.range.getRow());
  var p = w_armarPropiedad(reg, {}, {});
  var url = ScriptApp.getService().getUrl();
  var link = url ? url + '?v=subir&id=' + p.id : '';
  if (p.correo && link) {
    MailApp.sendEmail({
      to: p.correo,
      subject: APP.marca + ': suba las fotos de su propiedad',
      htmlBody:
        '<p>Hola ' + w_html(p.propietario.split(' ')[0]) + ',</p>' +
        '<p>Gracias por registrar su ' + w_html(p.tipo.toLowerCase() + ' en ' + p.zona) + '.</p>' +
        '<p>El último paso es subir las fotos. En cuanto las suba, la propiedad entra a nuestra ' +
        'plataforma y la comparamos con los compradores que ya tenemos registrados.</p>' +
        '<p><a href="' + link + '" style="background:#14202e;color:#fff;padding:12px 20px;' +
        'border-radius:6px;text-decoration:none;display:inline-block">Subir fotos</a></p>' +
        '<p>Recomendamos al menos 15 fotos: fachada, sala, cocina, cada dormitorio, baños y jardín.</p>' +
        '<p>' + w_html(APP.marca) + '</p>'
    });
  }
  w_avisarEquipo('Nueva propiedad: ' + p.tipo + ' en ' + p.zona,
    p.propietario + ' (' + p.telefono + ') registró ' + p.tipo + ' en ' + p.zona + ', ' +
    p.moneda + ' ' + p.precio + '. Link de fotos: ' + link);
}

function w_alNuevoComprador(e) {
  var reg = w_leerFila(e.range.getSheet(), e.range.getRow());
  w_avisarEquipo('Nuevo comprador: ' + m_v(reg, 'Nombre completo'),
    m_v(reg, 'Nombre completo') + ' (' + m_v(reg, 'Número de WhatsApp') + ') busca: ' + m_textoPresupuesto(reg));
}

function w_avisarEquipo(asunto, texto) {
  if (APP.correoAvisos) MailApp.sendEmail(APP.correoAvisos, APP.marca + ' · ' + asunto, texto);
}

/* ------------------------------------------------------------------ */
/* Lectura de datos                                                    */
/* ------------------------------------------------------------------ */

function w_leerTodas(nombre) {
  var datos = m_hojaRespuestas(nombre).getDataRange().getValues();
  if (datos.length < 2) return [];
  var enc = datos[0].map(function (h) { return String(h).trim(); });
  var out = [];
  for (var i = 1; i < datos.length; i++) {
    if (!datos[i][0]) continue;
    var reg = { fila: i + 1, ts: datos[i][0], _v: {} };
    for (var j = 0; j < enc.length; j++) reg._v[enc[j]] = datos[i][j];
    out.push(reg);
  }
  return out;
}

function w_leerFila(hoja, fila) {
  var n = hoja.getLastColumn();
  var enc = hoja.getRange(1, 1, 1, n).getValues()[0].map(function (h) { return String(h).trim(); });
  var val = hoja.getRange(fila, 1, 1, n).getValues()[0];
  var reg = { fila: fila, ts: val[0], _v: {} };
  for (var j = 0; j < n; j++) reg._v[enc[j]] = val[j];
  return reg;
}

function w_id(reg) {
  var ts = reg.ts;
  var base = ts instanceof Date ? String(Math.floor(ts.getTime() / 1000)) : String(ts);
  var tel = String(reg._v['Número de WhatsApp'] || '').replace(/\D/g, '');
  var d = Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, base + '|' + tel);
  return 'P' + d.slice(0, 3).map(function (b) {
    return ('0' + ((b + 256) % 256).toString(16)).slice(-2);
  }).join('').toUpperCase();
}

function w_propiedades() {
  var regs = w_leerTodas(MATCH_CONFIG.hojaPropietario);
  var fotos = w_indiceFotos();
  var estados = w_estados('est_');
  return regs.map(function (r) { return w_armarPropiedad(r, fotos, estados); })
    .sort(function (a, b) { return b.fecha < a.fecha ? -1 : 1; });
}

function w_armarPropiedad(r, fotos, estados) {
  var id = w_id(r);
  var listaFotos = fotos[id] || [];
  var guardado = estados[id];
  var estado = guardado ? guardado.estado : 'Publicada';
  if (estado === 'Publicada' && !listaFotos.length) estado = 'Esperando fotos';
  var ts = r.ts instanceof Date ? r.ts : new Date(r.ts);
  return {
    id: id,
    _reg: r,
    fecha: isNaN(ts) ? '' : ts.toISOString(),
    estado: estado,
    estadoFecha: guardado ? guardado.fecha : '',
    privado: /privado/i.test(m_v(r, '¿Cómo quiere que se muestre?')),
    operacion: m_v(r, '¿Quiere vender o rentar?'),
    tipo: m_v(r, 'Tipo de propiedad'),
    zona: m_v(r, 'Zona o municipio'),
    condominio: m_v(r, 'Nombre del condominio o residencial (si aplica)'),
    moneda: m_simbolo(m_v(r, 'Moneda')),
    precio: m_num(r, 'Precio que espera'),
    precioQ: m_aQ(m_num(r, 'Precio que espera'), m_v(r, 'Moneda'), MATCH_CONFIG.tipoCambio),
    precioMinimo: m_num(r, 'Precio mínimo que aceptaría'),
    dormitorios: m_num(r, 'Dormitorios'),
    banos: m_num(r, 'Baños completos'),
    mediosBanos: m_num(r, 'Medios baños'),
    parqueos: m_num(r, 'Parqueos'),
    m2c: m_num(r, 'Metros cuadrados de construcción'),
    m2t: m_num(r, 'Metros cuadrados de terreno'),
    niveles: m_num(r, 'Niveles'),
    anio: m_num(r, 'Año de construcción o de la última remodelación'),
    estadoProp: m_v(r, 'Estado de la propiedad'),
    ambientes: m_lista(r, '¿Qué ambientes tiene?'),
    amenidades: m_lista(r, 'Amenidades del condominio'),
    seguridad: m_v(r, 'Seguridad'),
    amueblada: m_v(r, '¿Se entrega amueblada?'),
    cuota: m_num(r, 'Cuota de mantenimiento mensual'),
    mascotas: m_v(r, 'Si es renta: ¿se permiten mascotas?'),
    descripcion: String(m_v(r, '¿Qué es lo que más le gusta de vivir ahí?')),
    fotos: listaFotos,
    propietario: String(m_v(r, 'Nombre completo')),
    telefono: String(m_v(r, 'Número de WhatsApp')),
    correo: String(m_v(r, 'Correo electrónico')),
    servicio: m_v(r, '¿Qué tipo de servicio le interesa?'),
    direccion: String(m_v(r, 'Dirección exacta'))
  };
}

function w_publica(p) {
  var campos = ['id', 'fecha', 'estado', 'privado', 'operacion', 'tipo', 'zona', 'condominio',
    'moneda', 'precio', 'precioQ', 'dormitorios', 'banos', 'mediosBanos', 'parqueos', 'm2c', 'm2t',
    'niveles', 'anio', 'estadoProp', 'ambientes', 'amenidades', 'seguridad', 'amueblada', 'cuota',
    'mascotas', 'descripcion', 'fotos'];
  var o = {};
  campos.forEach(function (k) { o[k] = p[k]; });
  return o;
}

function w_compradores() {
  var regs = w_leerTodas(MATCH_CONFIG.hojaComprador);
  var porTel = {}, orden = [];
  regs.forEach(function (r) {
    var tel = String(m_v(r, 'Número de WhatsApp')).replace(/\D/g, '') || ('fila' + r.fila);
    if (!(tel in porTel)) orden.push(tel);
    porTel[tel] = r;
  });
  var estados = w_estados('cmp_');
  return orden.map(function (tel) {
    var r = porTel[tel];
    var ts = r.ts instanceof Date ? r.ts : new Date(r.ts);
    var monC = m_v(r, 'Moneda de su presupuesto');
    return {
      _reg: r,
      tel: tel,
      nombre: String(m_v(r, 'Nombre completo')),
      telefono: String(m_v(r, 'Número de WhatsApp')),
      correo: String(m_v(r, 'Correo electrónico')),
      fecha: isNaN(ts) ? '' : ts.toISOString(),
      estado: estados[tel] ? estados[tel].estado : 'Activo',
      estadoFecha: estados[tel] ? estados[tel].fecha : '',
      operacion: m_v(r, '¿Busca comprar o rentar?'),
      tipos: m_lista(r, '¿Qué tipo de propiedad busca?'),
      zonas: m_lista(r, '¿En qué zonas o municipios sí buscaría?'),
      moneda: m_simbolo(monC),
      presupuestoMin: m_num(r, 'Presupuesto mínimo'),
      presupuestoMax: m_num(r, 'Presupuesto máximo'),
      presupuestoMaxQ: m_aQ(m_num(r, 'Presupuesto máximo'), monC, MATCH_CONFIG.tipoCambio),
      dormitorios: m_num(r, 'Dormitorios (mínimo)'),
      pago: m_v(r, '¿Cómo pagaría la propiedad?'),
      plazo: m_v(r, '¿Para cuándo necesita mudarse o cerrar el trato?'),
      exclusivas: m_v(r, '¿Le interesa tener acceso a propiedades exclusivas (no publicadas)?'),
      estiloVida: String(m_v(r, 'Cuéntenos cómo es un día normal en su casa ideal')),
      busca: m_textoPresupuesto(r)
    };
  });
}

function w_buscarPropiedad(id) {
  if (!/^P[0-9A-F]{6}$/.test(String(id))) return null;
  var regs = w_leerTodas(MATCH_CONFIG.hojaPropietario);
  for (var i = 0; i < regs.length; i++) {
    if (w_id(regs[i]) === id) return w_armarPropiedad(regs[i], w_indiceFotos(), {});
  }
  return null;
}

/* ------------------------------------------------------------------ */
/* Fotos en Google Drive                                               */
/* ------------------------------------------------------------------ */

function w_carpetaRaiz() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('carpetaFotos');
  if (id) {
    try { return DriveApp.getFolderById(id); } catch (e) {}
  }
  var f = DriveApp.createFolder('Fotos de propiedades · ' + APP.marca);
  try { f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (e) {}
  props.setProperty('carpetaFotos', f.getId());
  return f;
}

function w_carpetaPropiedad(id) {
  var raiz = w_carpetaRaiz();
  var it = raiz.getFoldersByName(id);
  return it.hasNext() ? it.next() : raiz.createFolder(id);
}

function w_indiceFotos() {
  var cache = CacheService.getScriptCache();
  var guardado = cache.get('fotos');
  if (guardado) return JSON.parse(guardado);
  var res = {};
  var subs = w_carpetaRaiz().getFolders();
  while (subs.hasNext()) {
    var s = subs.next(), arr = [], fs = s.getFiles();
    while (fs.hasNext()) {
      var f = fs.next();
      if (/^image\//.test(f.getMimeType())) arr.push({ id: f.getId(), n: f.getName() });
    }
    arr.sort(function (a, b) { return a.n < b.n ? -1 : 1; });
    res[s.getName()] = arr.map(function (x) { return x.id; });
  }
  try { cache.put('fotos', JSON.stringify(res), 300); } catch (e) {}
  return res;
}

/* ------------------------------------------------------------------ */
/* Utilidades                                                          */
/* ------------------------------------------------------------------ */

function w_verificar(clave) {
  var c = PropertiesService.getScriptProperties().getProperty('clavePanel');
  if (!c || String(clave) !== c) throw new Error('Clave incorrecta');
}

function w_estados(prefijo) {
  var all = PropertiesService.getScriptProperties().getProperties(), o = {};
  for (var k in all) {
    if (k.indexOf(prefijo) === 0) {
      try { o[k.slice(prefijo.length)] = JSON.parse(all[k]); } catch (e) {}
    }
  }
  return o;
}

function w_guardarEstado(clave, estado) {
  PropertiesService.getScriptProperties().setProperty(clave,
    JSON.stringify({ estado: estado, fecha: new Date().toISOString() }));
}

function w_urlForm(titulo) {
  var cache = CacheService.getScriptCache();
  var k = 'form_' + titulo;
  var u = cache.get(k);
  if (u) return u;
  try {
    u = m_buscarForm(titulo).getPublishedUrl();
    cache.put(k, u, 21600);
    return u;
  } catch (e) {
    return '';
  }
}

function w_html(s) {
  return String(s).replace(/[&<>"]/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
  });
}
