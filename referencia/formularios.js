/* ================================================================== */
/* Formularios dentro de la página                                     */
/* ================================================================== */
var ZONAS = ['Zona 1', 'Zona 4', 'Zona 9', 'Zona 10', 'Zona 13', 'Zona 14', 'Zona 15', 'Zona 16',
  'Carretera a El Salvador', 'Muxbal / Santa Catarina Pinula', 'Fraijanes', 'San José Pinula',
  'Mixco / San Cristóbal', 'Antigua Guatemala y alrededores', 'Villa Nueva', 'Interior del país'];
var TIPOS = ['Casa', 'Casa en condominio', 'Apartamento', 'Terreno', 'Finca', 'Local u oficina'];
var AMBIENTES = ['Estudio / oficina en casa', 'Cuarto de servicio', 'Family room', 'Bodega',
  'Terraza', 'Jardín', 'Piscina', 'Área de BBQ', 'Cuarto de lavandería', 'Walk-in closet'];
var AMENIDADES = ['Club house', 'Gimnasio', 'Áreas verdes', 'Canchas deportivas',
  'Juegos infantiles', 'Piscina comunitaria', 'Senderos', 'Salón de eventos'];
var GRID_AMB = '¿Qué tan importante es cada ambiente?';

function F(t, tipo, extra) { var o = { t: t, tipo: tipo }; for (var k in extra) o[k] = extra[k]; return o; }

var FORM_COMPRADOR = {
  titulo: 'Encuentre su Sintonía',
  intro: 'Cuéntenos cómo vive y qué busca. Al terminar le mostramos las propiedades con más Sintonía con usted.',
  pasos: [
    { titulo: 'Sus datos', campos: [
      F('Nombre completo', 'texto', { req: 1 }),
      F('Número de WhatsApp', 'tel', { req: 1, ayuda: 'Con código de país. Ejemplo: 502 5555 1234' }),
      F('Correo electrónico', 'email', { req: 1 }),
      F('¿Cómo prefiere que lo contactemos?', 'varias', { req: 1, ops: ['WhatsApp', 'Llamada', 'Correo'] }),
      F('¿En qué horario prefiere que lo contactemos?', 'una', { req: 1, ops: ['Mañana (8:00 a 12:00)', 'Tarde (12:00 a 17:00)', 'Noche (17:00 a 20:00)', 'Cualquier horario'] }),
      F('¿Busca para usted o en nombre de alguien más?', 'una', { req: 1, ops: ['Para mí / mi familia', 'Para una empresa', 'Para un familiar', 'Como inversionista'] })
    ]},
    { titulo: 'Qué busca', campos: [
      F('¿Busca comprar o rentar?', 'una', { req: 1, ops: ['Comprar', 'Rentar', 'Cualquiera de las dos'] }),
      F('¿Qué tipo de propiedad busca?', 'varias', { req: 1, ops: TIPOS }),
      F('¿Para qué la usaría?', 'una', { req: 1, ops: ['Vivienda principal', 'Segunda vivienda / fin de semana', 'Inversión para rentar', 'Oficina o negocio'] }),
      F('Moneda de su presupuesto', 'una', { req: 1, ops: ['Quetzales (Q)', 'Dólares (US$)'] }),
      F('Presupuesto mínimo', 'numero', { req: 1, ayuda: 'Si es renta, el monto mensual', medio: 1 }),
      F('Presupuesto máximo', 'numero', { req: 1, medio: 1 }),
      F('¿Para cuándo necesita mudarse o cerrar el trato?', 'una', { req: 1, ops: ['Menos de 3 meses', 'De 3 a 6 meses', 'De 6 a 12 meses', 'Sin prisa, si aparece la correcta'] })
    ]},
    { titulo: 'Dónde', campos: [
      F('¿En qué zonas o municipios sí buscaría?', 'varias', { req: 1, ops: ZONAS }),
      F('¿Hay zonas que descarta por completo?', 'varias', { ops: ZONAS }),
      F('¿Qué tipo de ubicación busca?', 'una', { req: 1, ops: ['Condominio cerrado con garita', 'Residencial con garita', 'Calle abierta', 'Me es indiferente'] }),
      F('¿Qué amenidades le gustaría que tuviera el condominio?', 'varias', { ops: AMENIDADES }),
      F('Cuota de mantenimiento mensual máxima que aceptaría', 'numero', { ayuda: 'En la misma moneda de su presupuesto' }),
      F('¿A qué lugares se traslada a diario y cuánto tiempo máximo aceptaría de camino?', 'parrafo', { ayuda: 'Ejemplo: oficina en zona 10, máximo 30 min; colegio en Carretera a El Salvador, máximo 20 min' })
    ]},
    { titulo: 'La propiedad', campos: [
      F('Dormitorios (mínimo)', 'numero', { req: 1, tercio: 1 }),
      F('Baños completos (mínimo)', 'numero', { req: 1, tercio: 1 }),
      F('Parqueos (mínimo)', 'numero', { req: 1, tercio: 1 }),
      F('Metros cuadrados de construcción que busca (aproximado)', 'numero', { medio: 1 }),
      F('Metros cuadrados de terreno que busca (aproximado)', 'numero', { medio: 1 }),
      F('Niveles', 'una', { ops: ['Una sola planta', 'Dos o más niveles', 'Me es indiferente'] }),
      F('¿En qué estado aceptaría la propiedad?', 'varias', { req: 1, ops: ['Lista para habitar', 'Para remodelar', 'En planos o preventa'] }),
      F('¿Amueblada?', 'una', { ops: ['Amueblada', 'Sin amueblar', 'Me es indiferente'] })
    ]},
    { titulo: 'Espacios', campos: [
      F(GRID_AMB, 'grid', { req: 1, filas: AMBIENTES, cols: ['Indispensable', 'Deseable', 'No me importa'], ayuda: 'Indispensable: si no lo tiene, no quiere verla.' }),
      F('Vista', 'escala', { bajo: 'No me importa', alto: 'Muy importante' }),
      F('Iluminación natural', 'escala', { bajo: 'No me importa', alto: 'Muy importante' }),
      F('Privacidad (no colindar con vecinos)', 'escala', { bajo: 'No me importa', alto: 'Muy importante' }),
      F('¿Qué estilo de casa le gusta más?', 'una', { ops: ['Moderno / contemporáneo', 'Minimalista', 'Colonial', 'Mediterráneo', 'Rústico / campestre', 'Me es indiferente'] })
    ]},
    { titulo: 'Su vida y forma de pago', campos: [
      F('Cuéntenos cómo es un día normal en su casa ideal', 'parrafo', { ayuda: 'Quiénes viven, si trabajan desde casa, si reciben visitas…' }),
      F('¿Tiene mascotas? ¿De qué tipo y tamaño?', 'texto'),
      F('¿Alguien en la familia necesita accesibilidad (sin gradas, elevador)?', 'una', { ops: ['Sí', 'No'] }),
      F('¿Cómo pagaría la propiedad?', 'una', { req: 1, ops: ['Contado', 'Crédito bancario', 'Mixto (enganche + crédito)'] }),
      F('Si es con crédito, ¿ya tiene precalificación bancaria?', 'una', { ops: ['Sí', 'No, pero quiero tramitarla', 'No aplica'] }),
      F('¿Necesita vender otra propiedad antes de comprar?', 'una', { req: 1, ops: ['Sí', 'No'] }),
      F('¿Le interesa tener acceso a propiedades exclusivas (no publicadas)?', 'una', { ops: ['Sí', 'No por ahora'] })
    ]}
  ]
};

var FORM_PROPIETARIO = {
  titulo: 'Venda o rente su propiedad',
  intro: 'Registre su propiedad y la comparamos con los compradores que ya tenemos. El precio mínimo y la dirección nunca se publican.',
  pasos: [
    { titulo: 'Sus datos', campos: [
      F('Nombre completo', 'texto', { req: 1 }),
      F('Número de WhatsApp', 'tel', { req: 1 }),
      F('Correo electrónico', 'email', { req: 1 }),
      F('¿Cuál es su relación con la propiedad?', 'una', { req: 1, ops: ['Soy el propietario', 'Apoderado', 'Familiar del propietario', 'Representante de una sociedad'] }),
      F('¿Qué tipo de servicio le interesa?', 'una', { req: 1, ops: ['Publicar por mi cuenta (autónomo)', 'Asesoría parcial', 'Servicio integral hasta el cierre', 'Quiero que me expliquen'] }),
      F('¿Está publicada con otra inmobiliaria o en redes sociales?', 'una', { req: 1, ops: ['No', 'Sí, sin exclusividad', 'Sí, con exclusividad'] }),
      F('¿Acepta que la compartamos con otros asesores para venderla más rápido?', 'una', { req: 1, ops: ['Sí', 'No', 'Quiero que me expliquen'] })
    ]},
    { titulo: 'Operación y precio', campos: [
      F('¿Quiere vender o rentar?', 'una', { req: 1, ops: ['Vender', 'Rentar', 'Cualquiera de las dos'] }),
      F('Moneda', 'una', { req: 1, ops: ['Quetzales (Q)', 'Dólares (US$)'] }),
      F('Precio que espera', 'numero', { req: 1, medio: 1, ayuda: 'Si es renta, el monto mensual' }),
      F('Precio mínimo que aceptaría', 'numero', { req: 1, medio: 1, ayuda: 'Confidencial: nunca se muestra' }),
      F('¿Para cuándo necesita cerrar?', 'una', { req: 1, ops: ['Menos de 3 meses', 'De 3 a 6 meses', 'De 6 a 12 meses', 'Sin prisa'] }),
      F('¿Acepta compradores con crédito bancario?', 'una', { req: 1, ops: ['Sí', 'No'] }),
      F('¿Aceptaría permuta?', 'una', { req: 1, ops: ['Sí', 'No', 'Depende'] }),
      F('¿Tiene hipoteca o gravamen vigente?', 'una', { req: 1, ops: ['Sí', 'No'] }),
      F('¿Cómo quiere que se muestre?', 'una', { req: 1, ops: ['Publicación abierta', 'Listado privado (solo compradores verificados)', 'Quiero que me aconsejen'] })
    ]},
    { titulo: 'Ubicación', campos: [
      F('Tipo de propiedad', 'una', { req: 1, ops: TIPOS }),
      F('Zona o municipio', 'una', { req: 1, ops: ZONAS }),
      F('Dirección exacta', 'texto', { req: 1, ayuda: 'Confidencial: solo para coordinar visitas' }),
      F('Nombre del condominio o residencial (si aplica)', 'texto'),
      F('Seguridad', 'una', { req: 1, ops: ['Condominio cerrado con garita', 'Residencial con garita', 'Calle abierta'] }),
      F('Amenidades del condominio', 'varias', { ops: AMENIDADES }),
      F('Cuota de mantenimiento mensual', 'numero')
    ]},
    { titulo: 'La propiedad', campos: [
      F('Dormitorios', 'numero', { req: 1, tercio: 1 }),
      F('Baños completos', 'numero', { req: 1, tercio: 1 }),
      F('Medios baños', 'numero', { tercio: 1 }),
      F('Parqueos', 'numero', { req: 1, tercio: 1 }),
      F('Metros cuadrados de construcción', 'numero', { req: 1, tercio: 1 }),
      F('Metros cuadrados de terreno', 'numero', { req: 1, tercio: 1 }),
      F('Niveles', 'numero', { req: 1, medio: 1 }),
      F('Año de construcción o de la última remodelación', 'numero', { req: 1, medio: 1 }),
      F('Estado de la propiedad', 'una', { req: 1, ops: ['Lista para habitar', 'Necesita remodelación', 'En planos o preventa'] }),
      F('¿Se entrega amueblada?', 'una', { req: 1, ops: ['Sí', 'No', 'Parcialmente'] })
    ]},
    { titulo: 'Espacios', campos: [
      F('¿Qué ambientes tiene?', 'varias', { ops: AMBIENTES }),
      F('Vista', 'escala', { bajo: 'Ninguna', alto: 'Espectacular' }),
      F('Iluminación natural', 'escala', { bajo: 'Poca', alto: 'Mucha' }),
      F('Privacidad', 'escala', { bajo: 'Colinda con vecinos', alto: 'Totalmente privada' }),
      F('Si es renta: ¿se permiten mascotas?', 'una', { ops: ['Sí', 'No', 'Solo pequeñas', 'No aplica'] }),
      F('Accesibilidad', 'varias', { ops: ['Sin gradas en el área principal', 'Elevador', 'Dormitorio en primer nivel'] }),
      F('¿Qué es lo que más le gusta de vivir ahí?', 'parrafo', { ayuda: 'Lo usamos para describirla a los compradores correctos' })
    ]},
    { titulo: 'Fotos y visitas', fotos: true, campos: [
      F('¿Qué días se puede visitar?', 'varias', { req: 1, ops: ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'] }),
      F('¿En qué horario?', 'varias', { req: 1, ops: ['Mañana', 'Tarde', 'Noche'] }),
      F('¿Quién abre la propiedad para las visitas?', 'una', { req: 1, ops: ['Yo', 'Un familiar', 'Personal de servicio', 'Inquilino actual', 'Dejo llave con ustedes'] }),
      F('¿Solo acepta visitas de compradores precalificados?', 'una', { req: 1, ops: ['Sí', 'No'] }),
      F('¿Qué documentos tiene disponibles?', 'varias', { ops: ['Escritura o certificación del Registro', 'Último recibo de IUSI', 'DPI del propietario', 'Poder del representante (si aplica)', 'Solvencia de cuota del condominio', 'Planos'] })
    ]}
  ]
};

function verFormulario(tipo) {
  var def = tipo === 'vender' ? FORM_PROPIETARIO : FORM_COMPRADOR;
  var R = {}, paso = 0, fotos = [];
  var nav = '<button class="btn ghost sm" onclick="go(\'catalogo\')">Ver propiedades</button>';
  $('#app').innerHTML = header(nav) +
    '<div class="wiz"><div class="wiz-head"><div class="eyebrow" id="wz-paso"></div>' +
    '<h1>' + esc(def.titulo) + '</h1><p class="muted">' + esc(def.intro) + '</p>' +
    '<div class="steps" id="wz-steps"></div></div>' +
    '<div class="wiz-card" id="wz"></div></div>';

  function pintar() {
    var p = def.pasos[paso];
    $('#wz-paso').textContent = 'Paso ' + (paso + 1) + ' de ' + def.pasos.length + ' · ' + p.titulo;
    $('#wz-steps').innerHTML = def.pasos.map(function (x, k) {
      return '<i class="' + (k < paso ? 'done' : k === paso ? 'on' : '') + '"></i>'; }).join('');
    var html = '<h2>' + esc(p.titulo) + '</h2><div class="fields">' + p.campos.map(campo).join('') + '</div>';
    if (p.fotos) {
      html += '<div class="field full"><label class="lbl">Fotos de la propiedad</label>' +
        '<div class="hint">Al menos 15: fachada, sala, cocina, cada dormitorio, baños y jardín. Con luz de día y el teléfono horizontal.</div>' +
        '<label class="drop" id="fdrop"><input type="file" id="ffiles" accept="image/*" multiple hidden>' +
        '<div class="serif" style="font-size:22px">Toque aquí para elegir fotos</div><div class="muted" style="font-size:13px">o arrástrelas · puede agregarlas después con el link que le enviaremos</div></label>' +
        '<div class="previews" id="fprev"></div></div>';
    }
    html += '<div class="err" id="wz-err"></div><div class="wiz-foot">' +
      (paso ? '<button class="btn ghost" id="atras">Atrás</button>' : '<span></span>') +
      '<button class="btn" id="sig">' + (paso === def.pasos.length - 1 ? 'Enviar' : 'Siguiente') + '</button></div>';
    $('#wz').innerHTML = html;
    enlazar(p);
    if (p.fotos) {
      fotos.forEach(previa);
      $('#ffiles').onchange = function (e) { agregarFotos(e.target.files); };
      var d = $('#fdrop');
      ['dragenter', 'dragover'].forEach(function (ev) { d.addEventListener(ev, function (e) { e.preventDefault(); d.classList.add('on'); }); });
      ['dragleave', 'drop'].forEach(function (ev) { d.addEventListener(ev, function (e) { e.preventDefault(); d.classList.remove('on'); }); });
      d.addEventListener('drop', function (e) { agregarFotos(e.dataTransfer.files); });
    }
    if (paso) $('#atras').onclick = function () { paso--; pintar(); window.scrollTo(0, 0); };
    $('#sig').onclick = function () {
      var faltan = validar(p);
      if (faltan.length) {
        $('#wz-err').textContent = 'Complete los campos marcados.';
        var el = $('[data-campo="' + faltan[0].replace(/"/g, '\\"') + '"]');
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
      if (paso < def.pasos.length - 1) { paso++; pintar(); window.scrollTo(0, 0); }
      else enviar();
    };
  }

  function agregarFotos(lista) {
    Array.prototype.forEach.call(lista, function (f) {
      if (!/^image\//.test(f.type) || fotos.length >= 30) return;
      fotos.push(f); previa(f);
    });
  }
  function previa(f) {
    var div = document.createElement('div');
    var img = document.createElement('img'); img.src = URL.createObjectURL(f);
    var x = document.createElement('button'); x.className = 'quitar'; x.textContent = '×'; x.setAttribute('aria-label', 'Quitar foto');
    x.onclick = function (e) { e.preventDefault(); fotos.splice(fotos.indexOf(f), 1); div.remove(); };
    div.appendChild(img); div.appendChild(x); $('#fprev').appendChild(div);
  }

  function campo(c) {
    var v = R[c.t], cls = 'field' + (c.medio ? ' half' : c.tercio ? ' third' : ' full');
    var lbl = '<label class="lbl">' + esc(c.t) + (c.req ? ' <span class="req">*</span>' : '') + '</label>' +
      (c.ayuda ? '<div class="hint">' + esc(c.ayuda) + '</div>' : '');
    var body = '';
    if (c.tipo === 'texto' || c.tipo === 'tel' || c.tipo === 'email' || c.tipo === 'numero') {
      var it = { texto: 'text', tel: 'tel', email: 'email', numero: 'text' }[c.tipo];
      body = '<input class="inp" type="' + it + '"' + (c.tipo === 'numero' ? ' inputmode="numeric"' : '') +
        ' data-in value="' + esc(v == null ? '' : (c.tipo === 'numero' ? n(v) : v)) + '">';
    } else if (c.tipo === 'parrafo') {
      body = '<textarea class="inp" rows="3" data-in>' + esc(v || '') + '</textarea>';
    } else if (c.tipo === 'una' || c.tipo === 'varias') {
      body = '<div class="pills">' + c.ops.map(function (o) {
        var on = c.tipo === 'una' ? v === o : (v || []).indexOf(o) >= 0;
        return '<button type="button" class="pill' + (on ? ' on' : '') + '" data-op="' + esc(o) + '">' + esc(o) + '</button>'; }).join('') + '</div>';
    } else if (c.tipo === 'escala') {
      body = '<div class="scale"><span>' + esc(c.bajo) + '</span>' + [1, 2, 3, 4, 5].map(function (k) {
        return '<button type="button" class="pill dot' + (v === k ? ' on' : '') + '" data-op="' + k + '">' + k + '</button>'; }).join('') + '<span>' + esc(c.alto) + '</span></div>';
    } else if (c.tipo === 'grid') {
      body = '<div class="gridq">' + c.filas.map(function (f) {
        var k = c.t + ' [' + f + ']', val = R[k];
        return '<div class="gr" data-fila="' + esc(f) + '"><span>' + esc(f) + '</span><div class="pills">' + c.cols.map(function (o) {
          return '<button type="button" class="pill sm' + (val === o ? ' on' : '') + '" data-op="' + esc(o) + '">' + esc(o) + '</button>'; }).join('') + '</div></div>'; }).join('') + '</div>';
    }
    return '<div class="' + cls + '" data-campo="' + esc(c.t) + '">' + lbl + body + '</div>';
  }

  function enlazar(p) {
    p.campos.forEach(function (c) {
      var box = $('[data-campo="' + c.t.replace(/"/g, '\\"') + '"]', $('#wz'));
      if (!box) return;
      var inp = $('[data-in]', box);
      if (inp) inp.addEventListener('input', function () {
        box.classList.remove('bad');
        if (c.tipo === 'numero') {
          var d = inp.value.replace(/[^0-9.]/g, '');
          R[c.t] = d === '' ? null : Number(d);
        } else R[c.t] = inp.value;
      });
      $all('.pill', box).forEach(function (b) {
        b.onclick = function () {
          box.classList.remove('bad');
          var op = b.dataset.op;
          if (c.tipo === 'una') { R[c.t] = R[c.t] === op ? null : op; }
          else if (c.tipo === 'escala') { R[c.t] = Number(op); }
          else if (c.tipo === 'varias') {
            var a = (R[c.t] || []).slice(), i = a.indexOf(op);
            if (i >= 0) a.splice(i, 1); else a.push(op);
            R[c.t] = a;
          } else if (c.tipo === 'grid') {
            var fila = b.closest('.gr').dataset.fila;
            R[c.t + ' [' + fila + ']'] = op;
            $all('.pill', b.closest('.gr')).forEach(function (x) { x.classList.toggle('on', x === b); });
            return;
          }
          var grupo = b.parentNode;
          $all('.pill', grupo).forEach(function (x) {
            var o = x.dataset.op;
            x.classList.toggle('on', c.tipo === 'varias' ? (R[c.t] || []).indexOf(o) >= 0 : String(R[c.t]) === o);
          });
        };
      });
    });
  }

  function validar(p) {
    var faltan = [];
    p.campos.forEach(function (c) {
      var ok = true, v = R[c.t];
      if (c.tipo === 'grid') {
        if (c.req) ok = c.filas.every(function (f) { return R[c.t + ' [' + f + ']']; });
      } else if (c.req) {
        ok = !(v == null || v === '' || (Array.isArray(v) && !v.length));
      }
      if (ok && v && c.tipo === 'email') ok = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v);
      if (ok && v && c.tipo === 'tel') ok = String(v).replace(/\D/g, '').length >= 8;
      var box = $('[data-campo="' + c.t.replace(/"/g, '\\"') + '"]');
      if (box) box.classList.toggle('bad', !ok);
      if (!ok) faltan.push(c.t);
    });
    if (!faltan.length) $('#wz-err').textContent = '';
    return faltan;
  }

  function limpio() {
    var o = {};
    for (var k in R) {
      var v = R[k];
      if (v == null || v === '' || (Array.isArray(v) && !v.length)) continue;
      o[k] = v;
    }
    if (o['Número de WhatsApp']) o['Número de WhatsApp'] = String(o['Número de WhatsApp']).replace(/[^\d]/g, '');
    return o;
  }

  function enviar() {
    var btn = $('#sig'); btn.disabled = true; btn.textContent = 'Enviando…';
    if (tipo === 'vender') {
      api('apiRegistrarPropietario', limpio()).then(function (r) { terminarPropietario(r, fotos); })
        .catch(function (e) { btn.disabled = false; btn.textContent = 'Enviar'; $('#wz-err').textContent = e.message || String(e); });
    } else {
      api('apiRegistrarComprador', limpio()).then(terminarComprador)
        .catch(function (e) { btn.disabled = false; btn.textContent = 'Enviar'; $('#wz-err').textContent = e.message || String(e); });
    }
  }

  pintar();
}

function terminarComprador(r) {
  window.scrollTo(0, 0);
  $('.wiz-head').innerHTML = '<div class="eyebrow">Perfil creado</div><h1>Listo, ' + esc(r.nombre) + '.</h1>' +
    '<p class="muted">Su búsqueda: ' + esc(r.resumen) + '. Cada propiedad nueva que entre se compara con su perfil y le avisamos por WhatsApp si tiene alta Sintonía.</p>';
  var altas = r.sintonias.filter(function (s) { return s.tipo === 'Sintonía' && s.score >= 75; });
  var otras = r.sintonias.filter(function (s) { return altas.indexOf(s) < 0; });
  function item(s) {
    var p = s.propiedad;
    return '<button class="res" data-id="' + esc(p.id) + '"><div class="res-img">' + foto(p, 0, 500) + '</div>' +
      '<div><div class="eyebrow">' + esc(p.zona) + '</div><div class="t">' + esc(titulo(p)) + '</div>' +
      '<div class="price" style="font-size:20px">' + esc(precioTxt(p)) + '</div><div class="x">' + esc(s.explicacion) + '</div></div>' +
      '<div class="res-ring">' + ring(s.score, 64) + '<span>Sintonía</span></div></button>';
  }
  $('#wz').innerHTML =
    (altas.length ? '<h2>' + altas.length + (altas.length === 1 ? ' propiedad tiene' : ' propiedades tienen') + ' alta Sintonía con usted</h2><div class="res-list">' + altas.map(item).join('') + '</div>'
      : '<h2>Todavía no tenemos una propiedad con alta Sintonía</h2><p class="muted">Su perfil queda activo. En cuanto entre una que encaje, le escribimos.</p>') +
    (otras.length ? '<h2 style="margin-top:28px">También podrían interesarle</h2><div class="res-list">' + otras.map(item).join('') + '</div>' : '') +
    '<div class="wiz-foot"><span></span><a class="btn" target="_blank" href="' + wa(INI.whatsapp, 'Hola, acabo de crear mi perfil de búsqueda y quiero hablar con un asesor.') + '">Hablar con un asesor</a></div>';
  api('apiCatalogo').then(function (d) { S.catalogo = d; });
  $all('.res').forEach(function (b) {
    b.onclick = function () {
      var abrir = function () { abrirFicha(b.dataset.id); };
      if (S.catalogo) abrir(); else api('apiCatalogo').then(function (d) { S.catalogo = d; abrir(); });
    };
  });
}

function terminarPropietario(r, fotos) {
  window.scrollTo(0, 0);
  $('.wiz-head').innerHTML = '<div class="eyebrow">Código ' + esc(r.id) + '</div><h1>Gracias, ' + esc(r.nombre) + '.</h1>' +
    '<p class="muted">Recibimos su propiedad.' + (r.interesados ? ' <b>' + r.interesados + (r.interesados === 1 ? ' comprador registrado tiene' : ' compradores registrados tienen') + ' alta Sintonía con ella.</b>' : '') + '</p>';
  if (!fotos.length) {
    $('#wz').innerHTML = '<h2>Falta un paso: las fotos</h2><p class="muted">Su propiedad se publica en cuanto suba las fotos.</p>' +
      '<div class="wiz-foot"><span></span><button class="btn" id="ir">Subir fotos ahora</button></div>';
    $('#ir').onclick = function () { INI.id = r.id; go('subir'); };
    return;
  }
  $('#wz').innerHTML = '<h2>Subiendo sus fotos</h2><div class="previews" id="up"></div><div class="bar"><i></i></div><div class="muted" id="upst" style="font-size:13px"></div>';
  var cajas = fotos.map(function (f) {
    var d = document.createElement('div'); var i = document.createElement('img'); i.src = URL.createObjectURL(f);
    d.appendChild(i); $('#up').appendChild(d); return d;
  });
  var hechos = 0;
  (function sig(k) {
    if (k >= fotos.length) {
      var pub = !r.privado;
      $('#wz').insertAdjacentHTML('beforeend',
        '<div class="okbox"><div class="serif" style="font-size:26px">' + (pub ? 'Su propiedad ya está publicada.' : 'Su propiedad quedó registrada como listado privado.') + '</div>' +
        hechos + ' fotos recibidas. ' + (pub ? 'Ya la estamos comparando con cada comprador que entra.' : 'Solo la mostraremos a compradores verificados.') + '</div>' +
        '<div class="wiz-foot"><span></span>' + (pub ? '<button class="btn" id="ver">Ver mi propiedad</button>' : '') + '</div>');
      if (pub) $('#ver').onclick = function () {
        go('catalogo');
        var t = setInterval(function () { if (S.catalogo) { clearInterval(t); abrirFicha(r.id); } }, 150);
      };
      return;
    }
    $('#upst').textContent = 'Subiendo foto ' + (k + 1) + ' de ' + fotos.length + '…';
    reducir(fotos[k]).then(function (b64) { return api('apiSubirFoto', r.id, b64); })
      .then(function () { hechos++; cajas[k].classList.add('ok'); })
      .catch(function () { cajas[k].style.opacity = .35; })
      .then(function () { $('#wz .bar i').style.width = Math.round(100 * (k + 1) / fotos.length) + '%'; sig(k + 1); });
  })(0);
}
