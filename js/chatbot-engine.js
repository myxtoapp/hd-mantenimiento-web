/* HD Mantenimiento · Asistente web (motor)
   ---------------------------------------------------------------------------
   Motor conversacional puro: sin DOM, sin red. Funciona en el navegador
   (window.HDChatEngine) y en Node (require / import) para las pruebas.
   Todos los datos salen de la web (index.html, propietarios.html, js/config.js)
   y de whatsapp-bot/data/hd-catalogo.json. No añadir precios ni servicios que no
   estén publicados. Los precios de los planes son SIEMPRE sin IVA.
   ------------------------------------------------------------------------- */
(function (raiz, fabrica) {
  if (typeof module === 'object' && module.exports) module.exports = fabrica();
  else raiz.HDChatEngine = fabrica();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* ======================= BASE DE CONOCIMIENTO ======================= */
  var KB = {
    empresa: {
      nombre: 'HD Mantenimiento',
      responsable: 'Hernán',
      telefono: '605 455 659',
      telefonoIntl: '+34605455659',
      whatsapp: '34605455659',
      email: 'info@hdmantenimiento.com',
      direccion: 'Calle Ali 8.2, bajo derecha',
      web: 'hdmantenimiento.com'
    },
    horario: {
      avisos: 'Avisos de lunes a viernes de 8:00 a 20:00 (el QR del portal recoge avisos las 24 h).',
      trabajos: 'Trabajos de 8:00 a 18:00.',
      respuesta_formulario: 'menos de 24 h laborables',
      respuesta_aviso: '24–48 h laborables según plan'
    },
    urgencias: {
      texto: 'Urgencias: sábados de 9:00 a 14:00, y 24 h solo en Premium. Salida fuera de horario: 80 € en Básico y Estándar, incluida en Premium.',
      salida_fuera_horario_eur: 80
    },
    cobertura: {
      zona: 'Málaga y alrededores',
      municipios: ['Málaga', 'Torremolinos', 'Benalmádena', 'Rincón de la Victoria', 'Alhaurín de la Torre', 'Alhaurín el Grande', 'Cártama', 'Almogía', 'Casabermeja', 'Totalán', 'Mijas', 'Fuengirola'],
      nota: 'Si tu comunidad está en el entorno y no aparece, se consulta con el responsable.'
    },
    servicios: [
      { id: 'fontaneria', nombre: 'Fontanería y desatascos', descripcion: 'Fugas, averías, bajantes, arquetas y atascos en zonas comunes.' },
      { id: 'electricidad', nombre: 'Electricidad de zonas comunes', descripcion: 'Iluminación de portal y escaleras, cuadros, garaje, porteros y averías de la instalación común.' },
      { id: 'cerrajeria', nombre: 'Cerrajería de portales y accesos', descripcion: 'Cerraduras, puertas de portal y garaje, buzones y accesos comunes.' },
      { id: 'albanileria', nombre: 'Albañilería y humedades', descripcion: 'Fisuras, humedades y reparaciones en fachadas, patios y zonas comunes.' },
      { id: 'pintura', nombre: 'Pintura de comunidades', descripcion: 'Portales, escaleras y garajes: pintura y acabados con el mínimo de molestias para los vecinos.' },
      { id: 'cubiertas', nombre: 'Cubiertas y terrazas', descripcion: 'Revisión y reparación de cubiertas, terrazas comunitarias y canalones.' },
      { id: 'otros_arreglos', nombre: 'Pequeñas obras y reparaciones de la comunidad', descripcion: 'Arreglos y mantenimiento de zonas comunes: portales, escaleras, patios, garajes, cubiertas y terrazas. Si no está en la lista, se cuenta y se valora.' }
    ],
    planes: [
      { id: 'basico', nombre: 'Básico', precio_vivienda_mes_eur: 1.25, minimo_comunidad_eur: 25, hora_oficial_eur: 30,
        incluye: ['Visita preventiva cada 3 meses', 'Respuesta en 48 h laborables', 'Informe anual para la junta', 'Hora de oficial a 30 €'] },
      { id: 'estandar', nombre: 'Estándar', precio_vivienda_mes_eur: 2.5, minimo_comunidad_eur: 50, hora_oficial_eur: 27, destacado: 'El más elegido',
        incluye: ['Visita mensual', '1 h de mano de obra incluida al mes', 'Respuesta en 24 h laborables', 'Informe trimestral', 'Hora de oficial a 27 €'] },
      { id: 'premium', nombre: 'Premium', precio_vivienda_mes_eur: 4, minimo_comunidad_eur: 100, hora_oficial_eur: 27,
        incluye: ['Visita cada 15 días', '3 h de mano de obra incluidas al mes', 'Urgencias incluidas, también 24 h', 'Informe mensual', 'Hora de oficial a 27 €'] }
    ],
    condiciones: {
      garaje_eur_plaza_mes: 0.4,
      app_incluida: 'La app HD Incidencias (avisos por QR) va incluida en todos los planes, sin coste extra.',
      desplazamiento: 'Desplazamiento a cualquier aviso incluido en los tres planes.',
      permanencia: 'Sin permanencia: te das de baja cuando quieras avisando con 30 días.',
      no_incluye: 'No incluye ascensor, limpieza, jardinería, piscina, desinsectación ni inspecciones oficiales.',
      material: 'El material se cobra aparte.'
    },
    proceso: {
      presupuesto_plazo: '48 h tras la visita',
      pasos: [
        'Aviso por WhatsApp, teléfono, formulario o QR',
        'Visita a la finca: se valora el trabajo y se hacen fotos',
        'Presupuesto por escrito, 48 h tras la visita; nada se ejecuta sin que la comunidad lo acepte',
        'Parte con fotos del resultado',
        'Factura a nombre de la comunidad, con el trabajo desglosado'
      ]
    },
    faqs: {
      horario: 'Avisos de lunes a viernes de 8:00 a 20:00 (el QR del portal recoge avisos las 24 h). Trabajos de 8:00 a 18:00.',
      urgencias: 'Urgencias: sábados de 9:00 a 14:00, y 24 h solo en Premium. Salida fuera de horario: 80 € en Básico y Estándar, incluida en Premium.',
      factura: 'La factura va a nombre de la comunidad de propietarios, con el trabajo desglosado, para que el administrador pueda presentarla en junta.',
      presupuesto_previo: 'Sí. Ningún trabajo se ejecuta sin un presupuesto por escrito aceptado por la comunidad o su administrador. El presupuesto llega 48 h tras la visita.',
      permanencia: 'Sin permanencia: te das de baja cuando quieras avisando con 30 días.',
      garaje: 'El garaje se suma en los tres planes: +0,40 € por plaza y mes, sin IVA.',
      desplazamiento: 'El desplazamiento a cualquier aviso está incluido en los tres planes.',
      no_incluye: 'Los planes no incluyen ascensor, limpieza, jardinería, piscina, desinsectación ni inspecciones oficiales. El material se cobra aparte.',
      material: 'El material se cobra aparte.',
      varias_comunidades: 'Sí, trabajamos con administradores: un único contacto para todas las comunidades de la cartera, con el historial de cada edificio.',
      iva: 'Todos los precios de los planes son sin IVA.',
      proceso: 'Así trabajamos: 1) aviso por WhatsApp, teléfono, formulario o QR; 2) visita a la finca, donde se valora el trabajo y se hacen fotos; 3) presupuesto por escrito, 48 h tras la visita (nada se ejecuta sin que la comunidad lo acepte); 4) parte con fotos del resultado; 5) factura a nombre de la comunidad, con el trabajo desglosado.'
    }
  };

  var ENDPOINT = 'https://formsubmit.co/ajax/info@hdmantenimiento.com';
  var ROLES = ['Administrador de fincas', 'Presidente de la comunidad', 'Vecino / propietario', 'Otro'];
  var PLAN_LABEL = 'Plan de mantenimiento';

  /* ============================ TEXTO ============================ */
  function sinAcentos(s) { return String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  function norm(s) { return sinAcentos(s).replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim(); }
  function tokens(n) { return n ? n.split(' ') : []; }
  function lev(a, b) {
    if (a === b) return 0; if (!a.length) return b.length; if (!b.length) return a.length;
    var prev = [], cur = [], i, j;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      cur = [i];
      for (j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = cur;
    }
    return prev[b.length];
  }
  // palabras corrientes que se parecen a claves y no deben activarlas por «error de tecleo»
  var NO_FUZZY = ['previo', 'previa', 'plazo', 'plazos', 'postal', 'forma', 'formas', 'cuanto', 'cuanta', 'puerta', 'puertas', 'pintas', 'presente', 'premio', 'precioso', 'plantas', 'planta', 'urgel', 'fugaz', 'garantia', 'servicial'];
  function tokenCoincide(tok, clave) {
    if (tok.indexOf(clave) === 0) return true;
    if (clave.length < 5 || tok.length < 4 || NO_FUZZY.indexOf(tok) >= 0) return false;
    if (tok[0] !== clave[0]) return false;
    var tol = clave.length >= 9 ? 2 : 1;
    for (var k = Math.max(3, clave.length - tol); k <= clave.length + tol; k++) {
      if (k > tok.length) break;
      if (lev(tok.slice(0, k), clave) <= tol) return true;
    }
    return false;
  }
  /** ¿El texto normalizado contiene alguna clave? Claves de una palabra: prefijo + tolerancia a erratas. Varias palabras: frase exacta. */
  function contiene(n, claves) {
    var toks = tokens(n);
    for (var i = 0; i < claves.length; i++) {
      var c = claves[i];
      if (c.indexOf(' ') >= 0) { if ((' ' + n + ' ').indexOf(' ' + c + ' ') >= 0 || (' ' + n).indexOf(' ' + c) >= 0) return true; continue; }
      for (var t = 0; t < toks.length; t++) if (tokenCoincide(toks[t], c)) return true;
    }
    return false;
  }
  function exacta(n, claves) { var s = ' ' + n + ' '; return claves.some(function (c) { return s.indexOf(' ' + c + ' ') >= 0; }); }
  function capitalizar(s) { return String(s).trim().split(/\s+/).map(function (w) { return w ? w[0].toUpperCase() + w.slice(1).toLowerCase() : w; }).join(' '); }
  function euros(n, decimales) {
    var num = Math.round(Number(n) * 100) / 100;
    if (!decimales && Number.isInteger(num)) return num + ' €';
    return num.toFixed(2).replace('.', ',') + ' €';
  }
  function clonar(o) { return JSON.parse(JSON.stringify(o)); }

  /* ============================ ENTIDADES ============================ */
  var MUNI_ALIAS = KB.cobertura.municipios.map(function (m) { return { nombre: m, alias: [norm(m)] }; });
  MUNI_ALIAS.forEach(function (m) { if (m.nombre === 'Rincón de la Victoria') m.alias.push('rincon'); if (m.nombre === 'Málaga') m.alias.push('malaga capital'); });
  var FUERA = ['velez malaga', 'torre del mar', 'marbella', 'estepona', 'nerja', 'antequera', 'ronda', 'coin', 'alora', 'pizarra', 'torrox', 'manilva', 'casares', 'benahavis', 'frigiliana', 'sevilla', 'granada', 'cordoba', 'cadiz', 'almeria', 'jaen', 'huelva', 'madrid', 'barcelona', 'valencia'];

  function detectarMunicipio(texto) {
    var n = norm(texto);
    if (/velez malaga|velez/.test(n)) return null;
    var toks = tokens(n), mejor = null;
    MUNI_ALIAS.forEach(function (m) {
      m.alias.forEach(function (a) {
        var w = a.split(' ').length, tol = a.length >= 9 ? 2 : a.length >= 6 ? 1 : 0;
        for (var i = 0; i + w <= toks.length; i++) {
          var trozo = toks.slice(i, i + w).join(' ');
          if (trozo === a || (tol && trozo[0] === a[0] && lev(trozo, a) <= tol)) { if (!mejor || a.length > mejor.len) mejor = { nombre: m.nombre, len: a.length }; }
        }
      });
    });
    if (mejor) return mejor.nombre;
    if (/(^|\s)alhaurin(\s|$)/.test(n)) return 'Alhaurín';
    return null;
  }
  var NO_LUGAR = /^(un|una|el|la|los|las|mi|mis|nuestra|nuestro|su|tu|casa|comunidad|edificio|piso|portal|zona|este|esta|ese|esa|que|todo|toda|ningun)$/;
  function detectarFueraZona(texto) {
    var n = norm(texto);
    for (var i = 0; i < FUERA.length; i++) if ((' ' + n + ' ').indexOf(' ' + FUERA[i] + ' ') >= 0) return capitalizar(FUERA[i]).replace('Velez Malaga', 'Vélez-Málaga').replace('Coin', 'Coín').replace('Alora', 'Álora').replace('Benahavis', 'Benahavís').replace('Cadiz', 'Cádiz').replace('Cordoba', 'Córdoba').replace('Almeria', 'Almería').replace('Jaen', 'Jaén');
    var m = n.match(/(?:soy de|somos de|vivo en|vivimos en|estoy en|estamos en|esta en|trabajais en|trabajas en|llegais a|llegais hasta|vais a|venis a|cubris|atendeis en|haceis en|en el municipio de|en la localidad de|en el pueblo de)\s+([a-z]+(?:\s+(?:de|del|la|el)\s+[a-z]+|\s+[a-z]+)?)/);
    if (m && !NO_LUGAR.test(m[1].split(' ')[0]) && !detectarMunicipio(m[1])) return capitalizar(m[1].split(' ').filter(function (w, i, a) { return !(i === a.length - 1 && /^(y|para|que|o)$/.test(w)); }).join(' '));
    return null;
  }

  function extraerTelefono(texto) {
    var s = String(texto || '');
    var re = /(?:\+|00)?\d[\d\s.\-()]{7,16}\d/g, m;
    while ((m = re.exec(s))) {
      var d = m[0].replace(/\D/g, '');
      if (d.indexOf('0034') === 0) d = d.slice(4); else if (d.length === 11 && d.indexOf('34') === 0) d = d.slice(2);
      if (d.length === 9 && /^[6789]/.test(d)) return d.slice(0, 3) + ' ' + d.slice(3, 6) + ' ' + d.slice(6);
    }
    return null;
  }
  function extraerEmail(texto) { var m = String(texto || '').match(/[^\s@<>()"',;:]+@[^\s@<>()"',;:]+\.[a-z]{2,}/i); return m ? m[0].toLowerCase() : null; }
  function numeroValido(v, min) { v = Number(v); return Number.isInteger(v) && v >= min && v < 5000 ? v : null; }
  function extraerViviendas(texto) {
    var n = norm(texto);
    var m = n.match(/(\d{1,4})\s*(?:viviendas?|pisos?|vecinos|propietarios|apartamentos|casas|puertas|hogares|unidades)/) || n.match(/(?:viviendas|pisos|vecinos)\s*(?:son|hay|somos|tenemos|de)?\s*(\d{1,4})/);
    return m ? numeroValido(m[1], 1) : null;
  }
  function extraerGarajes(texto) {
    var n = norm(texto);
    if (/\b(sin|no tiene|no tenemos|no hay|ningun) (garaje|plazas|parking|cochera)/.test(n)) return 0;
    var m = n.match(/(\d{1,4})\s*(?:plazas?|garajes?|aparcamientos?|cocheras?|parkings?)/) || n.match(/(?:garaje|parking|cochera|aparcamiento)\s*(?:de|con|tiene|tenemos)?\s*(\d{1,4})/);
    return m ? numeroValido(m[1], 0) : null;
  }
  var EMERG = ['urgente', 'urgentemente', 'emergencia', 'inund', 'reventad', 'reventa', 'cortocircuito', 'chispas', 'sale mucha agua', 'se sale el agua', 'sale agua', 'chorro', 'salta el agua', 'sin luz en todo', 'sin luz en el edificio', 'sin agua en todo', 'ahora mismo', 'cuanto antes', 'lo antes posible', 'muy grave'];
  function esUrgente(texto) { return contiene(norm(texto), EMERG); }

  /** Extrae todo lo útil de un texto libre. */
  function extraer(texto) {
    return {
      viviendas: extraerViviendas(texto), garajes: extraerGarajes(texto),
      telefono: extraerTelefono(texto), email: extraerEmail(texto),
      municipio: detectarMunicipio(texto), fueraZona: detectarFueraZona(texto),
      urgente: esUrgente(texto)
    };
  }

  /* ============================ INTENCIONES ============================ */
  var PAL_SERV = {
    fontaneria: ['fontaner', 'fuga', 'tuberia', 'cañeria', 'caneria', 'desatasc', 'atasc', 'atranc', 'grifo', 'bajante', 'arqueta', 'sifon', 'cisterna', 'agua', 'desague', 'alcantarill', 'saneamiento', 'goteo'],
    electricidad: ['electric', 'luz', 'luces', 'bombilla', 'cuadro electrico', 'portero', 'telefonillo', 'timbre', 'enchufe', 'iluminacion', 'apagon', 'fluorescente', 'automatico', 'diferencial', 'plafon', 'farola'],
    cerrajeria: ['cerraj', 'cerradur', 'llave', 'buzon', 'buzones', 'puerta del portal', 'puerta de garaje', 'puerta del garaje', 'candado', 'bombin', 'cerrojo'],
    albanileria: ['albanil', 'humedad', 'fisura', 'grieta', 'fachada', 'patio', 'desconch', 'moho', 'filtracion', 'azulejo', 'baldosa', 'solería', 'soleria', 'enlucido'],
    pintura: ['pintur', 'pintar', 'pintado'],
    cubiertas: ['cubierta', 'terraza', 'canalon', 'tejado', 'azotea', 'gotera', 'impermeab', 'teja'],
    otros_arreglos: ['reforma', 'obra', 'obras', 'reparacion', 'reparar', 'arreglo', 'arreglar', 'averia', 'mantenimiento puntual', 'chapuza', 'manitas']
  };
  function detectarServicio(texto) {
    var n = norm(texto);
    var orden = ['fontaneria', 'electricidad', 'cerrajeria', 'albanileria', 'pintura', 'cubiertas', 'otros_arreglos'];
    // «gotera» es de cubiertas aunque «agua» sea de fontanería
    if (contiene(n, ['gotera', 'tejado', 'azotea', 'canalon'])) return servicioPorId('cubiertas');
    for (var i = 0; i < orden.length; i++) if (contiene(n, PAL_SERV[orden[i]])) return servicioPorId(orden[i]);
    return null;
  }
  function servicioPorId(id) { for (var i = 0; i < KB.servicios.length; i++) if (KB.servicios[i].id === id) return KB.servicios[i]; return null; }
  function planPorTexto(n) { if (contiene(n, ['basico'])) return KB.planes[0]; if (contiene(n, ['estandar', 'standard'])) return KB.planes[1]; if (contiene(n, ['premium'])) return KB.planes[2]; return null; }

  var FAQ_CLAVES = [
    ['horario', ['horario', 'a que hora', 'cuando abris', 'cuando atendeis', 'abierto', 'abris', 'que horas']],
    ['factura', ['factura', 'a nombre de quien', 'quien paga']],
    ['presupuesto_previo', ['presupuesto antes', 'antes de empezar', 'sin presupuesto', 'presupuesto previo']],
    ['permanencia', ['permanencia', 'darse de baja', 'darme de baja', 'dar de baja', 'compromiso', 'contrato']],
    ['garaje', ['garaje', 'plaza de garaje', 'plazas', 'parking', 'cochera']],
    ['desplazamiento', ['desplazamiento', 'kilometraje', 'cobrais por venir', 'cobrais la visita', 'coste de la visita']],
    ['no_incluye', ['ascensor', 'limpieza', 'jardin', 'piscina', 'desinsect', 'inspeccion', 'que no incluye', 'no incluye']],
    ['material', ['material', 'materiales', 'recambios', 'piezas']],
    ['varias_comunidades', ['varias comunidades', 'cartera', 'administrador de fincas', 'administro', 'soy administrador', 'administradora']],
    ['iva', ['iva', 'impuestos']],
    ['proceso', ['como trabajais', 'como funciona', 'proceso', 'pasos', 'parte con fotos']]
  ];
  function detectarFaq(n) { for (var i = 0; i < FAQ_CLAVES.length; i++) if (contiene(n, FAQ_CLAVES[i][1])) return FAQ_CLAVES[i][0]; return null; }

  var W = {
    saludo: ['hola', 'buenas', 'buenos dias', 'buenas tardes', 'buenas noches', 'hey', 'ey', 'saludos', 'que tal', 'holi', 'hello', 'buen dia'],
    gracias: ['gracias', 'muchas gracias', 'genial', 'perfecto gracias', 'vale gracias', 'mil gracias'],
    adios: ['adios', 'hasta luego', 'chao', 'chau', 'nos vemos', 'hasta pronto'],
    humano: ['hablar con', 'persona', 'humano', 'hernan', 'que me llame', 'que me llamen', 'llamadme', 'llamame', 'responsable', 'agente', 'atencion personal'],
    contacto: ['telefono', 'llamar', 'correo', 'email', 'mail', 'direccion', 'oficina', 'donde estais', 'contacto', 'contactar', 'whatsapp', 'whats', 'wasap', 'guasap'],
    calc: ['calcul', 'calculadora', 'cuota', 'estimacion', 'orientativ', 'cuanto nos saldria', 'cuanto me saldria', 'cuanto saldria', 'cuanto pagariamos', 'cuanto pagaria', 'simul'],
    planes: ['plan', 'planes', 'tarifa', 'precio', 'cuanto cuesta', 'cuanto cobrais', 'cuanto vale', 'cuanto es', 'basico', 'estandar', 'premium', 'mantenimiento de la comunidad', 'mantenimiento de mi comunidad', 'mantenimiento mensual', 'mensualidad', 'abono', 'iguala', 'coste', 'cuesta'],
    precio: ['precio', 'cuanto', 'cuesta', 'tarifa', 'coste', 'vale', 'cobrais', 'presupuesto aproximado'],
    presupuesto: ['presupuesto', 'contratar', 'solicitar', 'solicitud', 'me interesa', 'nos interesa', 'formulario', 'apuntarnos', 'quiero el plan', 'cotizacion'],
    incidencias: ['incidencia', 'qr', 'codigo de seguimiento', 'seguimiento', 'avisar de', 'dar un aviso', 'dar aviso', 'reportar', 'notificar', 'app', 'aplicacion', 'tablero', 'panel', 'hd incidencias', 'demo'],
    zona: ['zona', 'zonas', 'municipio', 'municipios', 'cubris', 'cobertura', 'trabajais en', 'llegais', 'donde trabajais', 'hasta donde', 'venis a', 'vais a', 'alrededores', 'localidad'],
    particular: ['mi casa', 'mi piso', 'mi vivienda', 'mi apartamento', 'mi chalet', 'mi local', 'mi negocio', 'mi bar', 'mi tienda', 'particular', 'en casa', 'mi cocina', 'mi bano', 'mi oficina', 'unifamiliar'],
    servicios: ['servicio', 'servicios', 'que haceis', 'oficios', 'a que os dedicais', 'que trabajos', 'que ofreceis'],
    fuga: ['fuga', 'fugas', 'pierde agua', 'perdida de agua', 'escape de agua', 'gotea', 'goteo'],
    si: ['si', 'sii', 'sip', 'vale', 'ok', 'okey', 'claro', 'perfecto', 'venga', 'dale', 'de acuerdo', 'adelante', 'por favor', 'bueno', 'hazlo', 'por supuesto'],
    no: ['no', 'nop', 'nada', 'de momento no', 'ahora no', 'no gracias', 'ninguno', 'paso', 'mejor no']
  };
  function soloDe(n, lista) {
    if (!n) return false;
    var resto = ' ' + n + ' ';
    lista.slice().sort(function (a, b) { return b.length - a.length; }).forEach(function (w) { resto = resto.split(' ' + w + ' ').join(' '); });
    return !resto.replace(/\b(muy|pues|entonces|y|que|tal|equipo|hd|asistente|bot)\b/g, '').trim();
  }

  /** Intención principal de un texto libre (sin contexto). */
  function detectarIntencion(texto) {
    var n = norm(texto), ent = extraer(texto), serv = detectarServicio(texto);
    var r = { id: 'fallback', servicio: serv ? serv.id : null, entidades: ent };
    if (!n) { r.id = 'vacio'; return r; }
    var preguntaUrg = contiene(n, ['urgencias']) || (contiene(n, ['urgencia']) && /(atendeis|atiendes|haceis|teneis|horario|sabado|fin de semana|festivo|24|precio|cuanto|cobrais|incluid|cubris|que pasa con)/.test(n));
    if (preguntaUrg && !contiene(n, ['urgente', 'inund', 'ahora mismo', 'chorro', 'revent', 'emergencia', 'sale agua'])) { r.id = 'faq'; r.faq = 'urgencias'; return r; }
    if (ent.urgente || exacta(n, ['urgencia', 'es una urgencia', 'tengo una urgencia'])) { r.id = 'urgencia'; return r; }
    if (soloDe(n, W.saludo)) { r.id = 'saludo'; return r; }
    if (soloDe(n, W.gracias)) { r.id = 'gracias'; return r; }
    if (soloDe(n, W.adios)) { r.id = 'adios'; return r; }
    if (soloDe(n, W.si)) { r.id = 'si'; return r; }
    if (soloDe(n, W.no)) { r.id = 'no'; return r; }
    if (contiene(n, W.humano)) { r.id = 'humano'; return r; }
    if (ent.viviendas || (ent.garajes && contiene(n, W.calc)) || contiene(n, W.calc)) { r.id = 'calculo'; return r; }
    if (contiene(n, W.particular)) { r.id = 'particular'; return r; }
    if (contiene(n, W.fuga)) { r.id = 'fuga'; return r; }
    if (contiene(n, W.incidencias)) { r.id = 'incidencias'; return r; }
    if (contiene(n, W.presupuesto) && !contiene(n, ['presupuesto antes', 'presupuesto previo', 'sin presupuesto', 'antes de empezar'])) { r.id = 'presupuesto'; return r; }
    var faq = detectarFaq(n);
    if (serv && !(faq === 'garaje' && serv.id === 'otros_arreglos')) { r.id = 'servicio'; r.precio = contiene(n, W.precio); return r; }
    if (contiene(n, W.planes) && !(faq && faq !== 'garaje')) { r.id = 'planes'; r.plan = planPorTexto(n) ? planPorTexto(n).id : null; return r; }
    if (faq) { r.id = 'faq'; r.faq = faq; return r; }
    if (contiene(n, W.contacto)) { r.id = 'contacto'; return r; }
    if (ent.municipio || ent.fueraZona || contiene(n, W.zona)) { r.id = 'zona'; return r; }
    if (contiene(n, W.servicios)) { r.id = 'servicios'; return r; }
    return r;
  }

  /* ============================ CÁLCULO ============================ */
  /** Cuota orientativa: viviendas × precio (con el mínimo por comunidad como suelo) + plazas × 0,40 €. Sin IVA. */
  function calcularCuotas(viviendas, garajes) {
    var v = Number(viviendas) || 0, g = Number(garajes) || 0;
    var gar = Math.round(g * KB.condiciones.garaje_eur_plaza_mes * 100) / 100;
    return KB.planes.map(function (p) {
      var bruta = Math.round(v * p.precio_vivienda_mes_eur * 100) / 100;
      var aplicaMinimo = bruta < p.minimo_comunidad_eur;
      var base = aplicaMinimo ? p.minimo_comunidad_eur : bruta;
      var total = Math.round((base + gar) * 100) / 100;
      return { id: p.id, plan: p.nombre, base: base, garaje: gar, total: total, aplicaMinimo: aplicaMinimo, totalTexto: euros(total, true), destacado: !!p.destacado };
    });
  }
  function textoCuotas(calc) {
    return calcularCuotas(calc.viviendas, calc.garajes).map(function (f) { return f.plan + ' ' + f.totalTexto; }).join(' · ') + ' al mes (sin IVA)';
  }
  function descCalc(calc) {
    return calc.viviendas + (calc.viviendas === 1 ? ' vivienda' : ' viviendas') + (calc.garajes ? ' y ' + calc.garajes + (calc.garajes === 1 ? ' plaza' : ' plazas') + ' de garaje' : '');
  }

  /* ============================ ENLACES ============================ */
  var RUTAS = {
    inicio: 'index.html', servicios: 'index.html#servicios', planes: 'index.html#planes', vecinos: 'index.html#vecinos',
    como: 'index.html#como-trabajamos', zona: 'index.html#zona', faq: 'index.html#faq', presupuesto: 'index.html#presupuesto', contacto: 'index.html#presupuesto',
    propietarios: 'propietarios.html', incidencias: 'incidencias/', aviso: 'incidencias/aviso.html?c=ejemplo-a&p=Portal%201',
    seguimiento: 'incidencias/seguimiento.html', panel: 'incidencias/panel.html', privacidad: 'privacidad.html'
  };
  /** Resuelve un destino lógico de la web a una URL correcta desde cualquier página. ctx: { raiz: URL de la raíz del sitio acabada en «/», enPortada: bool } */
  function resolverEnlace(destino, ctx) {
    ctx = ctx || {};
    var ruta = RUTAS[destino] || destino;
    if (ctx.enPortada && ruta.indexOf('index.html#') === 0) return ruta.slice('index.html'.length);
    return (ctx.raiz || '') + ruta;
  }
  function urlTel() { return 'tel:' + KB.empresa.telefonoIntl; }
  function urlWa(texto) { return 'https://wa.me/' + KB.empresa.whatsapp + (texto ? '?text=' + encodeURIComponent(texto) : ''); }
  function urlMail() { return 'mailto:' + KB.empresa.email; }

  /* ===================== RESUMEN, WHATSAPP Y FORMSUBMIT ===================== */
  function camposSolicitud(d, calc) {
    var c = [];
    function add(k, v) { if (v !== undefined && v !== null && String(v).trim() !== '') c.push([k, String(v)]); }
    add('Nombre', d.nombre); add('Eres', d.rol); add('Teléfono', d.telefono); add('Correo', d.email);
    add('Municipio', d.localidad ? d.localidad + (d.cubierta === false ? ' (fuera de la zona habitual: lo valora ' + KB.empresa.responsable + ')' : '') : '');
    add('Servicio', d.servicio);
    if (d.viviendas) add('Viviendas', d.viviendas);
    if (d.garajes) add('Plazas de garaje', d.garajes);
    if (calc && calc.viviendas) add('Cuota orientativa', textoCuotas(calc));
    add('Detalle', d.detalle);
    return c;
  }
  /** Texto para WhatsApp con todos los datos. tipo: 'presupuesto' | 'urgencia' | 'calculo' */
  function textoWhatsApp(d, calc, tipo) {
    d = d || {};
    if (tipo === 'calculo' && calc) {
      return 'Hola, vengo de la web hdmantenimiento.com. He calculado la cuota orientativa para una comunidad de ' + descCalc(calc) + ': ' + textoCuotas(calc) + '. ¿Me preparáis un presupuesto?';
    }
    var cab = tipo === 'urgencia' ? '*URGENTE* · Aviso desde la web hdmantenimiento.com' : 'Hola, vengo de la web hdmantenimiento.com. *Solicitud de presupuesto*';
    var lineas = camposSolicitud(d, calc).map(function (kv) { return '• ' + kv[0] + ': ' + kv[1]; });
    return cab + (lineas.length ? '\n' + lineas.join('\n') : '');
  }
  function urlWhatsApp(d, calc, tipo) { return urlWa(textoWhatsApp(d, calc, tipo)); }

  /** Carga para https://formsubmit.co/ajax/info@hdmantenimiento.com (mismos nombres de campo que el formulario de la web). */
  function payloadFormSubmit(d, calc, tipo) {
    d = d || {};
    var motivo = tipo === 'urgencia' ? 'Avería urgente' : d.servicio === PLAN_LABEL ? 'Quiero un plan de mantenimiento' : d.servicioId ? 'Pedir presupuesto de una obra' : 'Otra consulta';
    var p = {
      'Nombre': d.nombre, 'Eres': d.rol, 'Teléfono': d.telefono, 'Correo': d.email, 'Motivo': motivo,
      'Municipio': d.localidad ? d.localidad + (d.cubierta === false ? ' (fuera de la zona habitual)' : '') : '',
      'Número de viviendas': d.viviendas ? String(d.viviendas) : '', 'Plazas de garaje': d.garajes ? String(d.garajes) : '',
      'Oficio': d.servicioId && d.servicio !== PLAN_LABEL ? d.servicio : '',
      'Cuota orientativa (sin IVA)': calc && calc.viviendas ? descCalc(calc) + ': ' + textoCuotas(calc) : '',
      'Mensaje': d.detalle, 'Origen': 'Asistente de la web (chat)',
      '_subject': tipo === 'urgencia' ? 'URGENTE · Aviso desde el asistente de hdmantenimiento.com' : 'Nuevo mensaje desde el asistente de hdmantenimiento.com',
      '_template': 'table', '_captcha': 'false'
    };
    if (d.email) p['_replyto'] = d.email;
    Object.keys(p).forEach(function (k) { if (p[k] === undefined || p[k] === null || p[k] === '') delete p[k]; });
    p['_honey'] = '';
    return p;
  }

  /* ============================ ESTADO ============================ */
  function crearEstado() { return { v: 1, esperando: null, flujo: null, calc: null, datos: {}, fallos: 0, chips: [], ultimaSolicitud: null }; }

  var CH = {
    calc: { etiqueta: 'Calcular la cuota', accion: 'calc' },
    planes: { etiqueta: 'Ver planes y precios', accion: 'planes' },
    urg: { etiqueta: 'Tengo una urgencia', accion: 'urgencia' },
    pres: { etiqueta: 'Pedir presupuesto', accion: 'presupuesto' },
    serv: { etiqueta: 'Servicios', accion: 'servicios' },
    inc: { etiqueta: 'Avisar de una avería (QR)', accion: 'incidencias' },
    zona: { etiqueta: 'Zona de trabajo', accion: 'zona' },
    contacto: { etiqueta: 'Hablar con Hernán', accion: 'contacto' },
    cancelar: { etiqueta: 'Cancelar', accion: 'cancelar' },
    seguir: { etiqueta: 'Seguir con mi solicitud', accion: 'continuar' }
  };
  function chipsInicio() { return [CH.calc, CH.planes, CH.urg, CH.pres, CH.serv, CH.inc, CH.zona]; }

  /* ============================ RESPUESTAS ============================ */
  function T(out, texto) { out.msgs.push({ tipo: 'texto', texto: texto }); }
  function A(out, acciones, extra) { var m = { tipo: 'acciones', acciones: acciones }; if (extra) for (var k in extra) m[k] = extra[k]; out.msgs.push(m); }
  var BTN = {
    tel: function () { return { etiqueta: 'Llamar al ' + KB.empresa.telefono, href: urlTel(), estilo: 'tel' }; },
    wa: function (txt, etq) { return { etiqueta: etq || 'Escribir por WhatsApp', href: urlWa(txt), estilo: 'wa', externo: true }; },
    mail: function () { return { etiqueta: KB.empresa.email, href: urlMail(), estilo: 'sec' }; }
  };

  function rSaludo(e, out) {
    T(out, '¡Hola! Soy el asistente virtual de **HD Mantenimiento**. Te ayudo con el mantenimiento y los arreglos de tu comunidad en ' + KB.cobertura.zona + ': planes y precios, una cuota orientativa al momento, urgencias, el aviso de averías por QR o tu solicitud de presupuesto.');
    T(out, '¿Qué necesitas?');
    out.chips = chipsInicio();
  }

  function rPlanes(e, out, planId) {
    var p = planId ? KB.planes.filter(function (x) { return x.id === planId; })[0] : null;
    if (p) T(out, 'Plan **' + p.nombre + '**: ' + euros(p.precio_vivienda_mes_eur, !Number.isInteger(p.precio_vivienda_mes_eur)) + ' por vivienda al mes, **sin IVA** (mínimo por comunidad: ' + euros(p.minimo_comunidad_eur) + '). Incluye: ' + p.incluye.join(', ').toLowerCase().replace('hora de oficial', 'hora de oficial') + '. Aquí lo tienes junto a los otros dos:');
    else T(out, 'Tenemos tres planes de mantenimiento para comunidades. Se paga por vivienda y por mes, y **todos los precios son sin IVA**.');
    out.msgs.push({
      tipo: 'planes',
      planes: KB.planes.map(function (x) {
        return { id: x.id, nombre: x.nombre, precio: euros(x.precio_vivienda_mes_eur, !Number.isInteger(x.precio_vivienda_mes_eur)), minimo: euros(x.minimo_comunidad_eur), incluye: x.incluye.slice(), destacado: x.destacado || '', elegido: !!(p && p.id === x.id) };
      }),
      comun: ['Garaje: +0,40 €/plaza al mes', 'Desplazamiento a cualquier aviso incluido', 'Sin permanencia: baja avisando con 30 días', 'App HD Incidencias (avisos por QR) incluida, sin coste extra'],
      nota: 'Precios por vivienda y mes, sin IVA. ' + KB.condiciones.no_incluye + ' ' + KB.condiciones.material
    });
    T(out, '¿Te calculo la cuota de tu comunidad? Dime cuántas viviendas tiene (y plazas de garaje, si hay). Por ejemplo: «32 viviendas y 20 plazas».');
    e.esperando = 'calc_viv';
    out.chips = [CH.calc, { etiqueta: 'Urgencias en los planes', accion: 'faq', valor: 'urgencias' }, { etiqueta: '¿Qué no incluye?', accion: 'faq', valor: 'no_incluye' }, CH.pres, { etiqueta: 'Ver los planes en la web', enlace: 'planes' }];
  }

  function rCalcPedirViviendas(e, out) {
    T(out, 'Vamos con la calculadora. ¿Cuántas viviendas tiene la comunidad?');
    e.esperando = 'calc_viv';
    out.chips = [{ etiqueta: '12 viviendas', texto: '12 viviendas' }, { etiqueta: '24 viviendas', texto: '24 viviendas' }, { etiqueta: '40 viviendas', texto: '40 viviendas' }, CH.cancelar];
  }
  function rCalcPedirGarajes(e, out) {
    T(out, '¿Y plazas de garaje? Dime cuántas hay (se suman +0,40 € por plaza al mes, sin IVA), o pulsa «Sin garaje».');
    e.esperando = 'calc_gar';
    out.chips = [{ etiqueta: 'Sin garaje', accion: 'calc_sin_garaje' }, { etiqueta: '10 plazas', texto: '10 plazas' }, { etiqueta: '20 plazas', texto: '20 plazas' }, { etiqueta: '40 plazas', texto: '40 plazas' }];
  }
  function rCalcResultado(e, out) {
    var c = e.calc, filas = calcularCuotas(c.viviendas, c.garajes || 0);
    e.esperando = null;
    T(out, 'Con **' + descCalc({ viviendas: c.viviendas, garajes: c.garajes || 0 }) + '**, esta es la cuota orientativa al mes (sin IVA):');
    out.msgs.push({
      tipo: 'calculo', viviendas: c.viviendas, garajes: c.garajes || 0, filas: filas,
      nota: 'Cuota orientativa por mes, sin IVA: viviendas × precio del plan, con el mínimo por comunidad de cada plan' + (c.garajes ? ', más ' + c.garajes + ' × 0,40 € de garaje' : '') + '. El material se cobra aparte. El presupuesto final te lo confirma ' + KB.empresa.responsable + '.',
      acciones: [
        { etiqueta: 'Pedir presupuesto con estos datos', accion: 'presupuesto_calc', estilo: 'prim' },
        BTN.wa(textoWhatsApp(null, { viviendas: c.viviendas, garajes: c.garajes || 0 }, 'calculo'), 'Enviar por WhatsApp')
      ]
    });
    out.chips = [{ etiqueta: 'Pedir presupuesto con estos datos', accion: 'presupuesto_calc' }].concat(c.garajes == null ? [{ etiqueta: 'Añadir plazas de garaje', accion: 'calc_garajes' }] : []).concat([{ etiqueta: 'Cambiar los números', accion: 'calc' }, { etiqueta: '¿Qué incluye cada plan?', accion: 'planes' }]);
  }

  function rUrgencia(e, out, texto) {
    e.esperando = null;
    var desc = texto && !/^(tengo una urgencia|urgencia|es urgente|si es urgente)$/i.test(norm(texto)) ? texto.trim().slice(0, 300) : '';
    T(out, 'Entendido, vamos rápido. Si hay una urgencia **ahora mismo**, lo más rápido es llamar directamente:');
    A(out, [
      { etiqueta: 'Llamar ahora · ' + KB.empresa.telefono, href: urlTel(), estilo: 'tel' },
      BTN.wa('*URGENTE* · Aviso desde la web hdmantenimiento.com' + (desc ? '\n' + desc : '\nTengo una urgencia en la comunidad.'), 'WhatsApp urgente'),
      { etiqueta: 'Que me llamen', accion: 'urgencia_callback', estilo: 'sec' }
    ], { estilo: 'urgente', titulo: 'Urgencia' });
    if (/fuga|agua|inund|tuberia|revent|chorro/.test(norm(texto || ''))) T(out, 'Mientras tanto, si sabes dónde está la llave de paso de la zona afectada y es seguro hacerlo, ciérrala.');
    T(out, KB.urgencias.texto);
    out.chips = [{ etiqueta: 'Que me llamen', accion: 'urgencia_callback' }, { etiqueta: 'No es urgente: pedir presupuesto', accion: 'presupuesto' }, CH.planes];
  }

  function rFuga(e, out, texto) {
    e.esperando = 'fuga';
    e.datos.servicioId = 'fontaneria';
    if (texto) e.datos.pendienteDetalle = texto.trim().slice(0, 300);
    T(out, 'Vaya, una fuga. Antes de nada: **¿está saliendo agua ahora mismo o hay riesgo de que se inunde algo?**');
    out.chips = [{ etiqueta: 'Sí, es urgente', accion: 'fuga_si' }, { etiqueta: 'No, puede esperar', accion: 'fuga_no' }];
  }

  function rServicio(e, out, id, precio) {
    var s = servicioPorId(id) || servicioPorId('otros_arreglos');
    e.datos.servicioId = s.id;
    T(out, 'Sí, nos encargamos de eso. **' + s.nombre + '**: ' + s.descripcion);
    if (precio) {
      T(out, 'No te puedo dar un precio cerrado sin ver el trabajo: se valora en la visita y el **presupuesto por escrito llega ' + KB.proceso.presupuesto_plazo + '**, sin ejecutar nada hasta que lo aceptéis. Como referencia, con plan de mantenimiento la hora de oficial va a 30 € (Básico) o 27 € (Estándar y Premium), sin IVA y con el material aparte.');
    } else {
      T(out, 'Funciona así: vamos a la finca, valoramos el trabajo y hacemos fotos. El **presupuesto por escrito te llega ' + KB.proceso.presupuesto_plazo + '** y no se ejecuta nada sin que la comunidad lo acepte. Al terminar, parte con fotos y factura a nombre de la comunidad.');
    }
    T(out, '¿Te preparo la solicitud de presupuesto? Son unos pocos datos y le llega directamente a ' + KB.empresa.responsable + '.');
    e.esperando = 'confirmar_presupuesto';
    out.chips = [{ etiqueta: 'Sí, pedir presupuesto', accion: 'presupuesto', valor: s.id }, { etiqueta: 'Es urgente', accion: 'urgencia' }, { etiqueta: 'Otros servicios', accion: 'servicios' }, CH.planes];
  }

  function rServicios(e, out) {
    T(out, 'Arreglos y mantenimiento de zonas comunes, con un solo equipo para todos los oficios:');
    out.msgs.push({ tipo: 'servicios', servicios: KB.servicios.map(function (s) { return { id: s.id, nombre: s.nombre, descripcion: s.descripcion }; }) });
    T(out, '¿Cuál necesitas? Te cuento cómo lo hacemos y te preparo el presupuesto.');
    out.chips = KB.servicios.map(function (s) { return { etiqueta: s.nombre.replace(' de comunidades', '').replace(' de zonas comunes', '').replace(' de portales y accesos', '').replace('Pequeñas obras y reparaciones de la comunidad', 'Pequeñas obras y reformas'), accion: 'servicio', valor: s.id }; });
  }

  function rParticular(e, out) {
    e.datos.rol = e.datos.rol || 'Otro';
    e.datos.particular = true;
    T(out, 'Hoy nuestro servicio está pensado para **comunidades de propietarios y sus zonas comunes** (portales, escaleras, patios, garajes, cubiertas y terrazas).');
    T(out, 'Si es para una vivienda o un local particular, lo tiene que valorar ' + KB.empresa.responsable + ' antes de decirte nada. ¿Quieres que le pase tu caso?');
    e.esperando = 'confirmar_presupuesto';
    out.chips = [{ etiqueta: 'Sí, pásale mi caso', accion: 'presupuesto' }, CH.contacto, { etiqueta: 'Es para mi comunidad', accion: 'servicios' }];
  }

  function rIncidencias(e, out) {
    T(out, 'Con **HD Incidencias**, los vecinos avisan de una avería sin instalar nada: escanean el **QR del portal** con la cámara del móvil, cuentan qué pasa con una foto y reciben un **código de seguimiento** para ver el estado (recibida, visita, presupuesto, en curso o cerrada) sin llamar.');
    T(out, 'Quien gestiona (presidente o administrador) lo ve todo en un tablero, y una incidencia solo se cierra con la **foto del trabajo y la factura**. Va incluida en todos los planes, sin coste extra. Si tu comunidad aún no tiene el QR, avisa por WhatsApp o por teléfono y queda registrado igual.');
    A(out, [
      { etiqueta: 'Ver la demo de incidencias', enlace: 'incidencias', estilo: 'prim' },
      { etiqueta: 'Probar un aviso por QR (ejemplo)', enlace: 'aviso', estilo: 'sec' },
      { etiqueta: 'Ver el seguimiento (ejemplo)', enlace: 'seguimiento', estilo: 'sec' },
      BTN.wa('Hola, quiero avisar de una avería en mi comunidad.', 'Avisar por WhatsApp')
    ], { titulo: 'Portal de incidencias', nota: 'La demo usa datos de ejemplo.' });
    out.chips = [{ etiqueta: 'Avisar de una avería ahora', accion: 'presupuesto', valor: 'aviso' }, CH.urg, { etiqueta: 'Servicio para propietarios', enlace: 'propietarios' }, CH.planes];
  }

  function listaMunicipios() { var m = KB.cobertura.municipios; return m.slice(0, -1).join(', ') + ' y ' + m[m.length - 1]; }
  function rZona(e, out, ent) {
    if (ent && ent.municipio) {
      e.datos.localidad = ent.municipio; e.datos.cubierta = true;
      T(out, ent.municipio === 'Alhaurín' ? 'Sí: trabajamos tanto en **Alhaurín de la Torre** como en **Alhaurín el Grande**.' : 'Sí, trabajamos en **' + ent.municipio + '**. Nuestra zona es ' + KB.cobertura.zona + ': ' + listaMunicipios() + '.');
      out.chips = [CH.calc, CH.pres, CH.serv, CH.planes];
      return;
    }
    if (ent && ent.fueraZona) {
      e.datos.localidad = ent.fueraZona; e.datos.cubierta = false;
      T(out, 'Nuestra zona habitual es **' + KB.cobertura.zona + '**: ' + listaMunicipios() + '. ' + ent.fueraZona + ' no está en esa lista.');
      T(out, 'Si tu comunidad está en el entorno, lo valora ' + KB.empresa.responsable + '. ¿Quieres que le pase tu caso?');
      e.esperando = 'confirmar_presupuesto';
      out.chips = [{ etiqueta: 'Sí, pásale mi caso', accion: 'presupuesto' }, CH.contacto, { etiqueta: 'No, gracias', accion: 'no' }];
      return;
    }
    T(out, 'Trabajamos en **' + KB.cobertura.zona + '**: ' + listaMunicipios() + '. ¿Tu comunidad está en el entorno y no aparece? Escríbenos y lo vemos.');
    A(out, [{ etiqueta: 'Ver el mapa de la zona', enlace: 'zona', estilo: 'sec' }]);
    out.chips = [CH.pres, CH.calc, CH.serv];
  }

  function rContacto(e, out) {
    T(out, 'Claro. Puedes hablar directamente con ' + KB.empresa.responsable + ':');
    A(out, [BTN.tel(), BTN.wa('Hola, vengo de la web hdmantenimiento.com y quería hacer una consulta.'), BTN.mail()], { titulo: 'Contacto' });
    T(out, KB.horario.avisos + ' ' + KB.horario.trabajos + ' Dirección: ' + KB.empresa.direccion + '.');
    out.chips = [{ etiqueta: 'Que me llamen', accion: 'presupuesto', valor: 'llamada' }, CH.pres, CH.urg];
  }

  function rFaq(e, out, id) {
    T(out, KB.faqs[id]);
    if (id === 'urgencias') { A(out, [BTN.tel()], { estilo: 'urgente' }); out.chips = [CH.urg, CH.planes, CH.pres]; return; }
    if (id === 'garaje') { out.chips = [CH.calc, CH.planes, CH.pres]; return; }
    out.chips = [CH.planes, CH.calc, CH.pres, CH.contacto];
  }

  function rFallback(e, out) {
    e.fallos = (e.fallos || 0) + 1;
    T(out, 'No estoy seguro de haberte entendido. Puedo ayudarte con los **planes y la cuota** de tu comunidad, **arreglos** (fontanería, electricidad, cerrajería, albañilería, pintura, cubiertas), **urgencias**, el **aviso de averías por QR** o tu **solicitud de presupuesto**.');
    if (e.fallos >= 2) { T(out, 'Si lo prefieres, habla directamente con ' + KB.empresa.responsable + ':'); A(out, [BTN.tel(), BTN.wa('Hola, vengo de la web hdmantenimiento.com y quería hacer una consulta.')]); }
    out.chips = chipsInicio();
  }

  /* ============================ FLUJO GUIADO ============================ */
  var PASOS = { presupuesto: ['nombre', 'rol', 'contacto', 'localidad', 'servicio', 'detalle'], urgencia: ['nombre', 'telefono', 'localidad', 'detalle'] };
  var OPCIONES_SERV = [{ id: 'plan', etiqueta: PLAN_LABEL }].concat(KB.servicios.map(function (s) { return { id: s.id, etiqueta: s.nombre }; }));

  function iniciarFlujo(e, out, tipo, pre) {
    var d = {};
    ['nombre', 'rol', 'telefono', 'email', 'localidad', 'cubierta', 'viviendas', 'garajes'].forEach(function (k) { if (e.datos[k] !== undefined && e.datos[k] !== null) d[k] = e.datos[k]; });
    if (e.datos.servicioId && tipo === 'presupuesto') { d.servicioId = e.datos.servicioId; d.servicio = servicioPorId(e.datos.servicioId).nombre; }
    if (e.datos.pendienteDetalle) d.detalle0 = e.datos.pendienteDetalle;
    pre = pre || {};
    for (var k in pre) d[k] = pre[k];
    e.flujo = { tipo: tipo, paso: null, datos: d, conCalc: !!pre.conCalc };
    e.esperando = null;
    if (tipo === 'urgencia') T(out, 'Te pido 4 datos y lo marcamos como **urgente**. Si es grave, no esperes: llama al ' + KB.empresa.telefono + '.');
    else T(out, 'Perfecto. Te pido unos datos y le llega a ' + KB.empresa.responsable + ' para preparar tu presupuesto (por escrito, ' + KB.proceso.presupuesto_plazo + '). Puedes escribir «cancelar» cuando quieras.');
    siguientePaso(e, out);
  }

  function pasoPendiente(f) {
    var d = f.datos, pasos = PASOS[f.tipo];
    for (var i = 0; i < pasos.length; i++) {
      var p = pasos[i];
      if (p === 'contacto' && (d.telefono || d.email)) continue;
      if (p === 'telefono' && d.telefono) continue;
      if (p === 'servicio' && d.servicio) continue;
      if (p === 'detalle' && d.detalle !== undefined) continue;
      if (p !== 'contacto' && p !== 'telefono' && p !== 'servicio' && p !== 'detalle' && d[p] !== undefined && d[p] !== null && d[p] !== '') continue;
      return p;
    }
    return null;
  }

  function siguientePaso(e, out) {
    var f = e.flujo, p = pasoPendiente(f);
    f.paso = p;
    if (!p) return resumen(e, out);
    var d = f.datos;
    switch (p) {
      case 'nombre': T(out, '¿Cómo te llamas?'); out.chips = [CH.cancelar]; break;
      case 'rol': T(out, 'Gracias, ' + d.nombre + '. ¿Eres…?'); out.chips = ROLES.map(function (r) { return { etiqueta: r, accion: 'rol', valor: r }; }).concat([CH.cancelar]); break;
      case 'contacto': T(out, '¿En qué **teléfono o correo** te contactamos?'); out.chips = [CH.cancelar]; break;
      case 'telefono': T(out, (d.nombre ? d.nombre + ', ¿' : '¿') + 'a qué **teléfono** te llamamos?'); out.chips = [CH.cancelar]; break;
      case 'localidad': T(out, f.tipo === 'urgencia' ? '¿Dónde es? Dime el **municipio** (y si quieres, la dirección).' : '¿En qué **municipio** está la comunidad o la finca?'); out.chips = ['Málaga', 'Torremolinos', 'Benalmádena', 'Fuengirola', 'Mijas'].map(function (m) { return { etiqueta: m, texto: m }; }).concat([CH.cancelar]); break;
      case 'servicio': T(out, '¿Qué necesitas?'); out.chips = OPCIONES_SERV.map(function (o) { return { etiqueta: o.etiqueta, accion: 'tipo', valor: o.id }; }).concat([{ etiqueta: 'Otra consulta', accion: 'tipo', valor: 'otra' }, CH.cancelar]); break;
      case 'detalle':
        if (f.tipo === 'urgencia') T(out, '¿Qué está pasando y dónde exactamente (portal, planta, garaje…)?');
        else if (d.servicio === PLAN_LABEL) T(out, 'Último paso: cuéntame lo que quieras añadir (comunidad o dirección, ' + (d.viviendas ? '' : 'número de viviendas, ') + 'garaje, qué os preocupa…). Si no hay nada más, escribe «nada».');
        else T(out, 'Último paso: cuéntame qué necesitas: qué ha pasado, dónde (portal, planta, garaje…) y desde cuándo.');
        out.chips = (d.detalle0 ? [{ etiqueta: 'Usar lo que ya te conté', accion: 'detalle_previo' }] : []).concat(d.servicio === PLAN_LABEL ? [{ etiqueta: 'Nada más', texto: 'nada' }] : []).concat([CH.cancelar]);
        break;
    }
  }

  function extraerNombre(texto) {
    var s = String(texto || '').replace(/[¿?¡!.,;:]+/g, ' ').trim();
    var m = s.match(/(?:me llamo|mi nombre es|soy|nombre)\s+([\p{L}][\p{L}'-]*(?:\s+[\p{L}][\p{L}'-]*){0,2})/iu);
    var c = m ? m[1] : s;
    var ps = c.split(/\s+/).filter(Boolean);
    if (!ps.length || ps.length > 4) return null;
    if (!ps.every(function (w) { return /^[\p{L}][\p{L}'-]*$/u.test(w); })) return null;
    var n = norm(c);
    if (soloDe(n, W.si) || soloDe(n, W.no) || soloDe(n, W.saludo) || contiene(n, ['presupuesto', 'urgen', 'plan', 'fontaner', 'precio'])) return null;
    return capitalizar(ps.slice(0, 3).join(' '));
  }

  function procesarPaso(e, out, accion, valor, texto) {
    var f = e.flujo, d = f.datos, p = f.paso, n = norm(texto), ent = extraer(texto);
    // datos que vengan «de regalo» en cualquier respuesta
    if (ent.telefono && !d.telefono) d.telefono = ent.telefono;
    if (ent.email && !d.email) d.email = ent.email;
    switch (p) {
      case 'nombre':
        var nom = extraerNombre(texto);
        if (!nom) { T(out, 'Perdona, no he pillado tu nombre. ¿Cómo te llamas?'); out.chips = [CH.cancelar]; return; }
        d.nombre = nom; break;
      case 'rol':
        if (accion === 'rol' && valor) d.rol = valor;
        else if (contiene(n, ['admin'])) d.rol = ROLES[0];
        else if (contiene(n, ['presi'])) d.rol = ROLES[1];
        else if (contiene(n, ['vecin', 'propietari', 'inquilin'])) d.rol = ROLES[2];
        else if (n) d.rol = texto.trim().slice(0, 60);
        else { siguientePaso(e, out); return; }
        break;
      case 'contacto':
        if (!d.telefono && !d.email) { T(out, 'No me parece un teléfono o un correo válido. Escríbeme, por ejemplo, «600 000 000» o «nombre@correo.com».'); out.chips = [CH.cancelar]; return; }
        break;
      case 'telefono':
        if (!d.telefono) { T(out, 'Necesito un teléfono para llamarte (9 cifras, por ejemplo «600 000 000»). Si es grave, llama tú directamente:'); A(out, [{ etiqueta: 'Llamar ahora · ' + KB.empresa.telefono, href: urlTel(), estilo: 'tel' }], { estilo: 'urgente' }); out.chips = [CH.cancelar]; return; }
        break;
      case 'localidad':
        var mun = ent.municipio, fuera = !mun;
        if (!n) { siguientePaso(e, out); return; }
        d.localidad = mun ? (mun === 'Alhaurín' ? capitalizar(texto.trim().slice(0, 60)) : mun) : capitalizar(texto.trim().slice(0, 60));
        d.cubierta = !fuera;
        if (mun && norm(texto) !== norm(mun)) d.direccion = texto.trim().slice(0, 160);
        if (fuera) T(out, 'Anotado. Nuestra zona habitual es ' + KB.cobertura.zona + ' (' + listaMunicipios() + '). ' + d.localidad + ' no está en la lista, así que lo valorará ' + KB.empresa.responsable + '.');
        break;
      case 'servicio':
        var op = null;
        if (accion === 'tipo') op = valor;
        else if (contiene(n, ['plan', 'mantenimiento', 'cuota', 'basico', 'estandar', 'premium'])) op = 'plan';
        else { var s = detectarServicio(texto); op = s ? s.id : n ? 'texto' : null; }
        if (!op) { siguientePaso(e, out); return; }
        if (op === 'plan') { d.servicio = PLAN_LABEL; d.servicioId = 'plan'; }
        else if (op === 'otra' || op === 'texto') { d.servicio = op === 'texto' ? texto.trim().slice(0, 80) : 'Otra consulta'; d.servicioId = null; if (op === 'texto' && !d.detalle0) d.detalle0 = texto.trim().slice(0, 300); }
        else { d.servicio = servicioPorId(op).nombre; d.servicioId = op; }
        break;
      case 'detalle':
        if (accion === 'detalle_previo' && d.detalle0) { d.detalle = d.detalle0; break; }
        if (d.servicio === PLAN_LABEL && soloDe(n, W.no.concat(['nada mas', 'nada', 'eso es todo', 'ya esta']))) { d.detalle = ''; break; }
        if (n.length < 3) { T(out, 'Cuéntame un poco más, aunque sea en una frase.'); return; }
        d.detalle = texto.trim().slice(0, 800);
        if (ent.viviendas && !d.viviendas) d.viviendas = ent.viviendas;
        if (ent.garajes && !d.garajes) d.garajes = ent.garajes;
        break;
    }
    siguientePaso(e, out);
  }

  function resumen(e, out) {
    var f = e.flujo, d = f.datos, urg = f.tipo === 'urgencia';
    var calc = (f.conCalc || d.servicio === PLAN_LABEL) && d.viviendas ? { viviendas: d.viviendas, garajes: d.garajes || 0 } : null;
    f.paso = 'resumen';
    T(out, urg ? 'Listo. Revisa el aviso urgente y envíalo:' : '¡Gracias, ' + d.nombre + '! Revisa tu solicitud:');
    out.msgs.push({
      tipo: 'resumen', titulo: urg ? 'Aviso urgente' : 'Tu solicitud de presupuesto', urgente: urg,
      campos: camposSolicitud(d, calc),
      acciones: [
        { etiqueta: urg ? 'Enviar aviso urgente' : 'Enviar solicitud', accion: 'enviar', estilo: 'prim' },
        { etiqueta: 'Enviar resumen por WhatsApp', href: urlWhatsApp(d, calc, urg ? 'urgencia' : 'presupuesto'), estilo: 'wa', externo: true }
      ].concat(urg ? [{ etiqueta: 'Llamar ahora · ' + KB.empresa.telefono, href: urlTel(), estilo: 'tel' }] : []),
      privacidad: true
    });
    out.chips = [{ etiqueta: urg ? 'Enviar aviso urgente' : 'Enviar solicitud', accion: 'enviar' }, { etiqueta: 'Corregir datos', accion: 'corregir' }, CH.cancelar];
  }

  /* ============================ ENTRADA PRINCIPAL ============================ */
  var ACC_FLUJO = { rol: 1, tipo: 1, detalle_previo: 1 };

  /**
   * responder(estado, entrada) → { estado, mensajes, chips }
   * entrada: texto libre (string) o { accion, valor, texto }.
   * Mensajes: { tipo: 'texto'|'planes'|'calculo'|'servicios'|'acciones'|'resumen', ... }
   */
  function responder(estadoPrevio, entrada) {
    var e = clonar(estadoPrevio || crearEstado());
    var out = { msgs: [], chips: [] };
    var accion = null, valor = null, texto = '';
    if (typeof entrada === 'string') texto = entrada; else if (entrada) { accion = entrada.accion || null; valor = entrada.valor == null ? null : entrada.valor; texto = entrada.texto || ''; }
    texto = String(texto).slice(0, 1000);
    procesar(e, out, accion, valor, texto);
    if (!out.chips.length) out.chips = chipsInicio();
    if (e.flujo && e.flujo.pausado && e.flujo.paso !== 'resumen' && !out.chips.some(function (c) { return c.accion === 'continuar'; })) out.chips = [CH.seguir].concat(out.chips).slice(0, 8);
    e.chips = out.chips;
    return { estado: e, mensajes: out.msgs, chips: out.chips };
  }

  function procesar(e, out, accion, valor, texto) {
    var n = norm(texto);
    // --- acciones de sistema
    if (accion === 'reset') { var nuevo = crearEstado(); for (var k in e) delete e[k]; for (k in nuevo) e[k] = nuevo[k]; return rSaludo(e, out); }
    if (accion === 'inicio') return rSaludo(e, out);
    if (accion === 'envio_ok' || accion === 'envio_error') {
      var urg = e.flujo && e.flujo.tipo === 'urgencia', d0 = e.flujo ? e.flujo.datos : (e.ultimaSolicitud || {}).datos || {};
      if (accion === 'envio_ok') {
        e.ultimaSolicitud = e.flujo ? clonar(e.flujo) : e.ultimaSolicitud;
        e.flujo = null;
        T(out, urg ? '**Aviso urgente recibido.** Si es grave, lo más rápido sigue siendo llamar al ' + KB.empresa.telefono + '.' : '**Recibido, te contestamos en ' + KB.horario.respuesta_formulario + '.** El presupuesto por escrito llega ' + KB.proceso.presupuesto_plazo + ' y no se ejecuta nada sin que lo aceptéis.');
        if (urg) A(out, [{ etiqueta: 'Llamar ahora · ' + KB.empresa.telefono, href: urlTel(), estilo: 'tel' }], { estilo: 'urgente' });
        out.chips = [CH.planes, CH.inc, { etiqueta: 'Nueva consulta', accion: 'reset' }];
      } else {
        T(out, '**No hemos podido enviar el mensaje.** Mándanos el resumen por WhatsApp (ya va con todos tus datos), llámanos al ' + KB.empresa.telefono + ' o escribe a ' + KB.empresa.email + '.');
        var calcE = e.flujo && (e.flujo.conCalc || d0.servicio === PLAN_LABEL) && d0.viviendas ? { viviendas: d0.viviendas, garajes: d0.garajes || 0 } : null;
        A(out, [{ etiqueta: 'Enviar resumen por WhatsApp', href: urlWhatsApp(d0, calcE, urg ? 'urgencia' : 'presupuesto'), estilo: 'wa', externo: true }, BTN.tel(), BTN.mail()]);
        out.chips = [{ etiqueta: 'Reintentar el envío', accion: 'enviar' }, CH.contacto];
      }
      return;
    }
    if (accion === 'cancelar' || (e.flujo && !e.flujo.pausado && /^(cancelar|cancela|salir|dejalo|olvidalo|para|parar|anular)$/.test(n))) {
      e.flujo = null; e.esperando = null;
      T(out, 'Hecho, lo dejamos aquí. ¿Te ayudo con otra cosa?');
      out.chips = chipsInicio(); return;
    }
    if (accion === 'continuar' && e.flujo) { e.flujo.pausado = false; T(out, 'Seguimos con tu solicitud.'); return siguientePaso(e, out); }
    if (accion === 'corregir' && e.flujo) {
      var dd = e.flujo.datos, keep = { servicio: dd.servicio, servicioId: dd.servicioId, viviendas: dd.viviendas, garajes: dd.garajes };
      e.datos = {}; e.flujo.datos = {}; for (var kk in keep) if (keep[kk] !== undefined) e.flujo.datos[kk] = keep[kk];
      T(out, 'Sin problema, volvemos a empezar con los datos.');
      return siguientePaso(e, out);
    }

    // --- flujo guiado activo
    if (e.flujo && !e.flujo.pausado && e.flujo.paso && e.flujo.paso !== 'resumen') {
      var saltaFuera = accion && !ACC_FLUJO[accion];
      if (!saltaFuera && !accion && esUrgente(texto) && e.flujo.tipo !== 'urgencia' && e.flujo.paso !== 'detalle') { e.flujo.pausado = true; return rUrgencia(e, out, texto); }
      if (!saltaFuera) return procesarPaso(e, out, accion, valor, texto);
      e.flujo.pausado = true;
    } else if (e.flujo && e.flujo.paso === 'resumen' && !accion && n) {
      e.flujo.pausado = true;
    }

    // --- acciones de botones/chips
    switch (accion) {
      case 'planes': return rPlanes(e, out, valor);
      case 'calc': e.calc = null; return rCalcPedirViviendas(e, out);
      case 'calc_garajes': return rCalcPedirGarajes(e, out);
      case 'calc_sin_garaje': if (!e.calc || !e.calc.viviendas) return rCalcPedirViviendas(e, out); e.calc.garajes = 0; return rCalcResultado(e, out);
      case 'urgencia': return rUrgencia(e, out, '');
      case 'fuga_si': return rUrgencia(e, out, 'fuga de agua');
      case 'fuga_no': return rServicio(e, out, 'fontaneria', false);
      case 'urgencia_callback': return iniciarFlujo(e, out, 'urgencia', { servicio: 'Urgencia', detalle0: e.datos.pendienteDetalle });
      case 'presupuesto':
        if (valor === 'aviso') return iniciarFlujo(e, out, 'presupuesto', { servicio: 'Aviso de avería', servicioId: null });
        if (valor === 'llamada') return iniciarFlujo(e, out, 'presupuesto', { servicio: 'Que me llamen', servicioId: null, detalle: '' });
        if (valor && servicioPorId(valor)) return iniciarFlujo(e, out, 'presupuesto', { servicioId: valor, servicio: servicioPorId(valor).nombre });
        return iniciarFlujo(e, out, 'presupuesto', e.datos.particular ? { servicio: 'Particular (lo valora ' + KB.empresa.responsable + ')', servicioId: null } : null);
      case 'presupuesto_calc':
        if (!e.calc || !e.calc.viviendas) return rCalcPedirViviendas(e, out);
        return iniciarFlujo(e, out, 'presupuesto', { servicio: PLAN_LABEL, servicioId: 'plan', viviendas: e.calc.viviendas, garajes: e.calc.garajes || 0, conCalc: true });
      case 'servicios': return rServicios(e, out);
      case 'servicio': return rServicio(e, out, valor, false);
      case 'incidencias': return rIncidencias(e, out);
      case 'zona': return rZona(e, out, null);
      case 'contacto': return rContacto(e, out);
      case 'faq': return KB.faqs[valor] ? rFaq(e, out, valor) : rFallback(e, out);
      case 'si': return contestarSi(e, out);
      case 'no': return contestarNo(e, out);
      case 'enviar': T(out, 'Para enviar, pulsa el botón «Enviar solicitud» del resumen.'); return;
    }

    // --- texto libre
    var ent = extraer(texto);
    if (ent.telefono) e.datos.telefono = ent.telefono;
    if (ent.email) e.datos.email = ent.email;
    if (ent.municipio && ent.municipio !== 'Alhaurín') { e.datos.localidad = ent.municipio; e.datos.cubierta = true; }

    // respuestas esperadas
    if (e.esperando === 'calc_viv' || e.esperando === 'calc_gar') {
      var soloNum = /^\d{1,4}$/.test(n) ? Number(n) : null;
      if (e.esperando === 'calc_viv' && (ent.viviendas || (soloNum && soloNum > 0))) {
        e.calc = { viviendas: ent.viviendas || soloNum, garajes: ent.garajes };
        if (ent.garajes == null) return rCalcPedirGarajes(e, out);
        return rCalcResultado(e, out);
      }
      if (e.esperando === 'calc_gar' && e.calc) {
        var g = ent.garajes != null ? ent.garajes : soloNum != null ? soloNum : soloDe(n, W.no.concat(['sin garaje', 'no hay', 'no tiene', 'no tenemos', 'cero'])) ? 0 : null;
        if (g != null && g < 5000) { e.calc.garajes = g; if (ent.viviendas) e.calc.viviendas = ent.viviendas; return rCalcResultado(e, out); }
      }
      if (soloDe(n, W.no)) { e.esperando = null; T(out, 'Sin problema. ¿Te ayudo con otra cosa?'); out.chips = chipsInicio(); return; }
    }
    if (e.esperando === 'fuga') {
      if (soloDe(n, W.si) || esUrgente(texto)) return rUrgencia(e, out, e.datos.pendienteDetalle || texto);
      if (soloDe(n, W.no) || /puede esperar|no es urgente/.test(n)) return rServicio(e, out, 'fontaneria', false);
    }

    var it = detectarIntencion(texto);
    if (it.id !== 'fallback') e.fallos = 0;
    switch (it.id) {
      case 'vacio': out.chips = e.chips && e.chips.length ? e.chips : chipsInicio(); return;
      case 'urgencia': e.datos.pendienteDetalle = texto.trim().slice(0, 300); return rUrgencia(e, out, texto);
      case 'saludo': return rSaludo(e, out);
      case 'gracias': T(out, '¡A ti! Si necesitas algo más, aquí estoy.'); out.chips = chipsInicio(); return;
      case 'adios': T(out, '¡Hasta pronto! Si surge algo en la comunidad, ya sabes dónde estamos: ' + KB.empresa.telefono + '.'); return;
      case 'si': return contestarSi(e, out);
      case 'no': return contestarNo(e, out);
      case 'humano': case 'contacto': return rContacto(e, out);
      case 'calculo':
        var viv = ent.viviendas || (e.calc && e.calc.viviendas) || null;
        if (!viv) { e.calc = { viviendas: null, garajes: ent.garajes }; return rCalcPedirViviendas(e, out); }
        e.calc = { viviendas: viv, garajes: ent.garajes != null ? ent.garajes : (ent.viviendas ? null : (e.calc && e.calc.garajes)) };
        e.datos.viviendas = viv; if (e.calc.garajes != null) e.datos.garajes = e.calc.garajes;
        return rCalcResultado(e, out);
      case 'particular': if (it.servicio) e.datos.servicioId = it.servicio; e.datos.pendienteDetalle = texto.trim().slice(0, 300); return rParticular(e, out);
      case 'fuga': return rFuga(e, out, texto);
      case 'incidencias': return rIncidencias(e, out);
      case 'presupuesto':
        e.datos.pendienteDetalle = n.split(' ').length > 3 ? texto.trim().slice(0, 300) : e.datos.pendienteDetalle;
        if (it.servicio) e.datos.servicioId = it.servicio;
        if (contiene(n, ['plan', 'mantenimiento', 'basico', 'estandar', 'premium', 'cuota'])) return iniciarFlujo(e, out, 'presupuesto', { servicio: PLAN_LABEL, servicioId: 'plan' });
        return iniciarFlujo(e, out, 'presupuesto', it.servicio ? { servicioId: it.servicio, servicio: servicioPorId(it.servicio).nombre } : null);
      case 'servicio': e.datos.pendienteDetalle = texto.trim().slice(0, 300); return rServicio(e, out, it.servicio, it.precio);
      case 'planes': return rPlanes(e, out, it.plan);
      case 'faq': return rFaq(e, out, it.faq);
      case 'zona': return rZona(e, out, ent);
      case 'servicios': return rServicios(e, out);
    }
    return rFallback(e, out);
  }

  function contestarSi(e, out) {
    if (e.esperando === 'confirmar_presupuesto') {
      var sid = e.datos.servicioId;
      if (e.datos.particular) return iniciarFlujo(e, out, 'presupuesto', { servicio: 'Particular (lo valora ' + KB.empresa.responsable + ')', servicioId: sid || null });
      return iniciarFlujo(e, out, 'presupuesto', sid && servicioPorId(sid) ? { servicioId: sid, servicio: servicioPorId(sid).nombre } : null);
    }
    if (e.esperando === 'calc_viv') return rCalcPedirViviendas(e, out);
    if (e.esperando === 'fuga') return rUrgencia(e, out, 'fuga de agua');
    T(out, '¡Genial! ¿Con qué te ayudo?'); out.chips = chipsInicio();
  }
  function contestarNo(e, out) {
    if (e.esperando === 'fuga') return rServicio(e, out, 'fontaneria', false);
    e.esperando = null;
    T(out, 'Sin problema. Si te surge cualquier cosa, aquí estoy.'); out.chips = chipsInicio();
  }

  return {
    KB: KB, ENDPOINT: ENDPOINT, ROLES: ROLES,
    norm: norm, lev: lev, contiene: contiene, euros: euros,
    extraer: extraer, extraerTelefono: extraerTelefono, extraerEmail: extraerEmail, extraerViviendas: extraerViviendas, extraerGarajes: extraerGarajes,
    detectarMunicipio: detectarMunicipio, detectarFueraZona: detectarFueraZona, detectarServicio: detectarServicio, detectarIntencion: detectarIntencion,
    calcularCuotas: calcularCuotas, textoCuotas: textoCuotas,
    resolverEnlace: resolverEnlace, urlWhatsApp: urlWhatsApp, textoWhatsApp: textoWhatsApp, payloadFormSubmit: payloadFormSubmit,
    crearEstado: crearEstado, responder: responder
  };
});
