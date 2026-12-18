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
      direccion: 'Calle Aly 8, bajo derecha',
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
  var API = { ENDPOINT: ENDPOINT };
  var ROLES = ['Administrador de fincas', 'Presidente de la comunidad', 'Vecino / propietario', 'Otro'];
  var PLAN_LABEL = 'Plan de mantenimiento';

  /* ======================= CONFIGURACIÓN EDITABLE (panel de administración) ======================= */
  var KB_BASE = JSON.parse(JSON.stringify(KB));
  var RUTA_INCIDENCIAS = 'incidencias/';
  function configPorDefecto() {
    var servicios = {}; KB_BASE.servicios.forEach(function (s) { servicios[s.id] = s.descripcion; });
    return {
      version: 1,
      respuestas: {
        bienvenida: '¡Hola! Soy el asistente virtual de **HD Mantenimiento**. Te ayudo con el mantenimiento y los arreglos de tu comunidad en Málaga y alrededores: planes y precios, una cuota orientativa al momento, urgencias, el aviso de averías por QR o tu solicitud de presupuesto.',
        saludoConNombre: 'Hola {nombre}, ¿cómo estás? ¿En qué puedo ayudarte?',
        saludoSinNombre: '¡Hola! ¿Cómo estás? ¿En qué puedo ayudarte?',
        tuteo: true,
        fallback: 'No estoy seguro de haberte entendido. Puedo ayudarte con los **planes y la cuota** de tu comunidad, **arreglos** (fontanería, electricidad, cerrajería, albañilería, pintura, cubiertas), **urgencias**, el **aviso de averías por QR** o tu **solicitud de presupuesto**.',
        servicios: servicios,
        faqs: JSON.parse(JSON.stringify(KB_BASE.faqs))
      },
      flujos: {
        urgencias: { activo: true, telefono: '605 455 659', mensajeWhatsApp: '*URGENTE* · Aviso desde la web hdmantenimiento.com', texto: KB_BASE.urgencias.texto },
        incidencias: { activo: true, texto: 'Con **HD Incidencias**, los vecinos avisan de una avería sin instalar nada: escanean el **QR del portal** con la cámara del móvil, cuentan qué pasa con una foto y reciben un **código de seguimiento** para ver el estado (recibida, visita, presupuesto, en curso o cerrada) sin llamar.', url: 'incidencias/' },
        presupuesto: { activo: true, pedirRol: true, pedirMunicipio: true, emailFormSubmit: 'info@hdmantenimiento.com', whatsapp: '34605455659' }
      },
      calculadora: {
        planes: KB_BASE.planes.map(function (p) { return { id: p.id, nombre: p.nombre, precioVivienda: p.precio_vivienda_mes_eur, minimo: p.minimo_comunidad_eur }; }),
        garajePlaza: KB_BASE.condiciones.garaje_eur_plaza_mes,
        etiquetaIva: 'sin IVA'
      },
      llm: { activo: true, timeoutMs: 6000 }
    };
  }
  var CFG = configPorDefecto();
  function IVA() { return CFG.calculadora.etiquetaIva || 'sin IVA'; }
  function fusionar(base, extra) {
    if (extra === undefined || extra === null) return base;
    if (Array.isArray(base)) {
      if (!Array.isArray(extra)) return base;
      return base.map(function (b, i) { var x = b && b.id ? extra.filter(function (y) { return y && y.id === b.id; })[0] : extra[i]; return fusionar(b, x); });
    }
    if (base && typeof base === 'object') {
      if (!extra || typeof extra !== 'object') return base;
      var o = {}; for (var k in base) o[k] = fusionar(base[k], extra[k]); return o;
    }
    if (typeof base === 'number') { var nnum = Number(extra); return typeof extra !== 'boolean' && extra !== '' && isFinite(nnum) && nnum >= 0 ? nnum : base; }
    if (typeof base === 'boolean') return typeof extra === 'boolean' ? extra : base;
    if (typeof base === 'string') return typeof extra === 'string' && extra.trim() ? extra.slice(0, 8000) : base;
    return base;
  }
  /** Aplica la configuración pública (GET /api/config). null o {} → valores por defecto. */
  function aplicarConfig(cfg) {
    CFG = fusionar(configPorDefecto(), cfg || {});
    var limpio = JSON.parse(JSON.stringify(KB_BASE));
    Object.keys(limpio).forEach(function (k) { KB[k] = limpio[k]; });
    CFG.calculadora.planes.forEach(function (p) { KB.planes.forEach(function (kp) { if (kp.id === p.id) { kp.precio_vivienda_mes_eur = p.precioVivienda; kp.minimo_comunidad_eur = p.minimo; } }); });
    KB.condiciones.garaje_eur_plaza_mes = CFG.calculadora.garajePlaza;
    KB.servicios.forEach(function (s) { if (CFG.respuestas.servicios[s.id]) s.descripcion = CFG.respuestas.servicios[s.id]; });
    Object.keys(CFG.respuestas.faqs).forEach(function (k) { KB.faqs[k] = CFG.respuestas.faqs[k]; });
    KB.urgencias.texto = CFG.flujos.urgencias.texto;
    KB.empresa.whatsapp = String(CFG.flujos.presupuesto.whatsapp).replace(/\D/g, '') || KB_BASE.empresa.whatsapp;
    RUTA_INCIDENCIAS = CFG.flujos.incidencias.url || 'incidencias/';
    API.ENDPOINT = 'https://formsubmit.co/ajax/' + (/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(CFG.flujos.presupuesto.emailFormSubmit) ? CFG.flujos.presupuesto.emailFormSubmit : KB_BASE.empresa.email);
    return configActual();
  }
  function configActual() { return JSON.parse(JSON.stringify(CFG)); }
  function urlTelUrg() { var d = String(CFG.flujos.urgencias.telefono).replace(/\D/g, ''); if (d.length === 9) d = '34' + d; return 'tel:+' + d; }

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
  var NO_FUZZY = ['cuando', 'cuantos', 'cuantas', 'previo', 'previa', 'plazo', 'plazos', 'postal', 'forma', 'formas', 'cuanto', 'cuanta', 'puerta', 'puertas', 'pintas', 'presente', 'premio', 'precioso', 'plantas', 'planta', 'urgel', 'fugaz', 'garantia', 'servicial'];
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
    var m = n.match(/(\d{1,4})\s*(?:viviendas?|pisos?|vecinos|propietarios|apartamentos|casas|puertas|hogares|unidades|familias)/) || n.match(/(?:bloque|edificio|comunidad|finca)\s+(?:de|con)\s+(?:unos\s+|unas\s+)?(\d{1,4})(?!\s*(?:plazas?|garajes?|plantas?|portales?|anos))/) || n.match(/(?:viviendas|pisos|vecinos)\s*(?:son|hay|somos|tenemos|de)?\s*(\d{1,4})/);
    return m ? numeroValido(m[1], 1) : null;
  }
  function extraerGarajes(texto) {
    var n = norm(texto);
    if (/\b(sin|no tiene|no tenemos|no hay|ningun) (garaje|plazas|parking|cochera)/.test(n)) return 0;
    var m = n.match(/(\d{1,4})\s*(?:plazas?|garajes?|aparcamientos?|cocheras?|parkings?)/) || n.match(/(?:garaje|parking|cochera|aparcamiento)\s*(?:de|con|tiene|tenemos)?\s*(\d{1,4})/);
    return m ? numeroValido(m[1], 0) : null;
  }
  var EMERG = ['urgente', 'urgentemente', 'emergencia', 'inund', 'reventad', 'reventa', 'cortocircuito', 'chispas', 'sale mucha agua', 'se sale el agua', 'sale agua', 'chorro', 'salta el agua', 'sin luz en todo', 'sin luz en el edificio', 'sin agua en todo', 'ahora mismo', 'cuanto antes', 'lo antes posible', 'muy grave', 'se nos sale', 'se esta saliendo', 'esta saliendo el agua', 'esta saliendo agua', 'saliendo el agua', 'saliendo agua', 'sale el agua', 'sale a chorros', 'agua por todos lados', 'agua por todas partes', 'cae agua', 'chorrea', 'tuberia rota', 'se ha roto la tuberia', 'se ha reventado', 'olor a quemado', 'huele a quemado', 'saltan chispas', 'nos inundamos', 'socorro', 'es grave', 'esto es una emergencia'];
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
    electricidad: ['electric', 'luz', 'luces', 'fundid', 'sin luz', 'no hay luz', 'interruptor', 'bombilla', 'cuadro electrico', 'portero', 'telefonillo', 'timbre', 'enchufe', 'iluminacion', 'apagon', 'fluorescente', 'automatico', 'diferencial', 'plafon', 'farola'],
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
    humano: ['hablar con', 'persona', 'humano', 'hernan', 'que me llame', 'que me llamen', 'llamadme', 'llamame', 'responsable', 'agente', 'atencion personal', 'me pasas con', 'pasame con', 'alguien real', 'alguien de verdad'],
    contacto: ['telefono', 'llamar', 'correo', 'email', 'mail', 'direccion', 'oficina', 'donde estais', 'contacto', 'contactar', 'whatsapp', 'whats', 'wasap', 'guasap'],
    calc: ['calcul', 'calculadora', 'cuota', 'estimacion', 'orientativ', 'cuanto nos saldria', 'cuanto me saldria', 'cuanto saldria', 'cuanto pagariamos', 'cuanto pagaria', 'simul', 'cuanto tendriamos que pagar', 'que nos costaria', 'cuanto nos costaria', 'cuanto costaria', 'cuanto sale al mes', 'cuanto al mes', 'por vecino al mes', 'cuanto nos sale', 'cuanto me sale'],
    planes: ['plan', 'planes', 'que me cobrais', 'que cobrais', 'tarifa', 'precio', 'cuanto cuesta', 'cuanto cobrais', 'cuanto vale', 'cuanto es', 'basico', 'estandar', 'premium', 'mantenimiento de la comunidad', 'mantenimiento de mi comunidad', 'mantenimiento mensual', 'mensualidad', 'abono', 'iguala', 'coste', 'cuesta'],
    precio: ['precio', 'cuanto', 'cuesta', 'tarifa', 'coste', 'vale', 'cobrais', 'presupuesto aproximado'],
    presupuesto: ['presupuesto', 'contratar', 'solicitar', 'solicitud', 'me interesa', 'nos interesa', 'formulario', 'apuntarnos', 'quiero el plan', 'cotizacion', 'que vengais', 'que venga alguien', 'venir a ver', 'pasar a ver', 'echar un vistazo', 'mandar a alguien', 'mandeis a alguien'],
    incidencias: ['incidencia', 'qr', 'codigo de seguimiento', 'seguimiento', 'avisar de', 'dar un aviso', 'dar aviso', 'dar parte', 'como aviso', 'como avisan', 'como pueden avisar', 'como podemos avisar', 'escanear', 'reportar', 'notificar', 'app', 'aplicacion', 'tablero', 'panel', 'hd incidencias', 'demo'],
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
    return calcularCuotas(calc.viviendas, calc.garajes).map(function (f) { return f.plan + ' ' + f.totalTexto; }).join(' · ') + ' al mes (' + IVA() + ')';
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
    var ruta = destino === 'incidencias' ? RUTA_INCIDENCIAS : (RUTAS[destino] || destino);
    if (/^https?:\/\//.test(ruta)) return ruta;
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
    var cab = tipo === 'urgencia' ? CFG.flujos.urgencias.mensajeWhatsApp : 'Hola, vengo de la web hdmantenimiento.com. *Solicitud de presupuesto*';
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
  function chipsInicio() { return [CH.calc, CH.planes, CFG.flujos.urgencias.activo ? CH.urg : CH.contacto, CFG.flujos.presupuesto.activo ? CH.pres : null, CH.serv, CFG.flujos.incidencias.activo ? CH.inc : null, CH.zona].filter(Boolean); }

  /* ============================ RESPUESTAS ============================ */
  function T(out, texto) { out.msgs.push({ tipo: 'texto', texto: texto }); }
  function A(out, acciones, extra) { var m = { tipo: 'acciones', acciones: acciones }; if (extra) for (var k in extra) m[k] = extra[k]; out.msgs.push(m); }
  var BTN = {
    tel: function () { return { etiqueta: 'Llamar al ' + KB.empresa.telefono, href: urlTel(), estilo: 'tel' }; },
    wa: function (txt, etq) { return { etiqueta: etq || 'Escribir por WhatsApp', href: urlWa(txt), estilo: 'wa', externo: true }; },
    mail: function () { return { etiqueta: KB.empresa.email, href: urlMail(), estilo: 'sec' }; }
  };

  function rSaludo(e, out) {
    T(out, CFG.respuestas.bienvenida);
    T(out, e.datos && e.datos.nombre ? 'Hola ' + e.datos.nombre + ', ¿qué necesitas?' : '¿Qué necesitas?');
    out.chips = chipsInicio();
  }

  function rPlanes(e, out, planId) {
    var p = planId ? KB.planes.filter(function (x) { return x.id === planId; })[0] : null;
    if (p) T(out, 'Plan **' + p.nombre + '**: ' + euros(p.precio_vivienda_mes_eur, !Number.isInteger(p.precio_vivienda_mes_eur)) + ' por vivienda al mes, **' + IVA() + '** (mínimo por comunidad: ' + euros(p.minimo_comunidad_eur) + '). Incluye: ' + p.incluye.join(', ').toLowerCase().replace('hora de oficial', 'hora de oficial') + '. Aquí lo tienes junto a los otros dos:');
    else T(out, 'Tenemos tres planes de mantenimiento para comunidades. Se paga por vivienda y por mes, y **todos los precios son ' + IVA() + '**.');
    out.msgs.push({
      tipo: 'planes', iva: IVA(),
      planes: KB.planes.map(function (x) {
        return { id: x.id, nombre: x.nombre, precio: euros(x.precio_vivienda_mes_eur, !Number.isInteger(x.precio_vivienda_mes_eur)), minimo: euros(x.minimo_comunidad_eur), incluye: x.incluye.slice(), destacado: x.destacado || '', elegido: !!(p && p.id === x.id) };
      }),
      comun: ['Garaje: +' + euros(KB.condiciones.garaje_eur_plaza_mes, true) + '/plaza al mes', 'Desplazamiento a cualquier aviso incluido', 'Sin permanencia: baja avisando con 30 días', 'App HD Incidencias (avisos por QR) incluida, sin coste extra'],
      nota: 'Precios por vivienda y mes, ' + IVA() + '. ' + KB.condiciones.no_incluye + ' ' + KB.condiciones.material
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
    T(out, '¿Y plazas de garaje? Dime cuántas hay (se suman +' + euros(KB.condiciones.garaje_eur_plaza_mes, true) + ' por plaza al mes, ' + IVA() + '), o pulsa «Sin garaje».');
    e.esperando = 'calc_gar';
    out.chips = [{ etiqueta: 'Sin garaje', accion: 'calc_sin_garaje' }, { etiqueta: '10 plazas', texto: '10 plazas' }, { etiqueta: '20 plazas', texto: '20 plazas' }, { etiqueta: '40 plazas', texto: '40 plazas' }];
  }
  function rCalcResultado(e, out) {
    var c = e.calc, filas = calcularCuotas(c.viviendas, c.garajes || 0);
    e.esperando = null;
    T(out, 'Con **' + descCalc({ viviendas: c.viviendas, garajes: c.garajes || 0 }) + '**, esta es la cuota orientativa al mes (' + IVA() + '):');
    out.msgs.push({
      tipo: 'calculo', iva: IVA(), viviendas: c.viviendas, garajes: c.garajes || 0, filas: filas,
      nota: 'Cuota orientativa por mes, ' + IVA() + ': viviendas × precio del plan, con el mínimo por comunidad de cada plan' + (c.garajes ? ', más ' + c.garajes + ' × ' + euros(KB.condiciones.garaje_eur_plaza_mes, true) + ' de garaje' : '') + '. El material se cobra aparte. El presupuesto final te lo confirma ' + KB.empresa.responsable + '.',
      acciones: [
        { etiqueta: 'Pedir presupuesto con estos datos', accion: 'presupuesto_calc', estilo: 'prim' },
        BTN.wa(textoWhatsApp(null, { viviendas: c.viviendas, garajes: c.garajes || 0 }, 'calculo'), 'Enviar por WhatsApp')
      ]
    });
    out.chips = [{ etiqueta: 'Pedir presupuesto con estos datos', accion: 'presupuesto_calc' }].concat(c.garajes == null ? [{ etiqueta: 'Añadir plazas de garaje', accion: 'calc_garajes' }] : []).concat([{ etiqueta: 'Cambiar los números', accion: 'calc' }, { etiqueta: '¿Qué incluye cada plan?', accion: 'planes' }]);
  }

  function rUrgencia(e, out, texto) {
    if (!CFG.flujos.urgencias.activo) return rContacto(e, out);
    e.esperando = null;
    var desc = texto && !/^(tengo una urgencia|urgencia|es urgente|si es urgente)$/i.test(norm(texto)) ? texto.trim().slice(0, 300) : '';
    T(out, 'Entendido, vamos rápido. Si hay una urgencia **ahora mismo**, lo más rápido es llamar directamente:');
    A(out, [
      { etiqueta: 'Llamar ahora · ' + CFG.flujos.urgencias.telefono, href: urlTelUrg(), estilo: 'tel' },
      BTN.wa(CFG.flujos.urgencias.mensajeWhatsApp + (desc ? '\n' + desc : '\nTengo una urgencia en la comunidad.'), 'WhatsApp urgente'),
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
    if (!CFG.flujos.incidencias.activo) return rContacto(e, out);
    T(out, CFG.flujos.incidencias.texto);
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
    T(out, CFG.respuestas.fallback);
    if (e.fallos >= 2) { T(out, 'Si lo prefieres, habla directamente con ' + KB.empresa.responsable + ':'); A(out, [BTN.tel(), BTN.wa('Hola, vengo de la web hdmantenimiento.com y quería hacer una consulta.')]); }
    out.chips = chipsInicio();
  }

  /* ============================ FLUJO GUIADO ============================ */
  var PASOS = { presupuesto: ['nombre', 'rol', 'contacto', 'localidad', 'servicio', 'detalle'], urgencia: ['nombre', 'telefono', 'localidad', 'detalle'] };
  var OPCIONES_SERV = [{ id: 'plan', etiqueta: PLAN_LABEL }].concat(KB.servicios.map(function (s) { return { id: s.id, etiqueta: s.nombre }; }));

  function iniciarFlujo(e, out, tipo, pre) {
    if (tipo === 'presupuesto' && !CFG.flujos.presupuesto.activo) return rContacto(e, out);
    if (tipo === 'urgencia' && !CFG.flujos.urgencias.activo) return rContacto(e, out);
    var d = {};
    ['nombre', 'rol', 'telefono', 'email', 'localidad', 'cubierta', 'viviendas', 'garajes'].forEach(function (k) { if (e.datos[k] !== undefined && e.datos[k] !== null) d[k] = e.datos[k]; });
    if (e.datos.servicioId && tipo === 'presupuesto') { d.servicioId = e.datos.servicioId; d.servicio = servicioPorId(e.datos.servicioId).nombre; }
    if (e.datos.pendienteDetalle) d.detalle0 = e.datos.pendienteDetalle;
    pre = pre || {};
    for (var k in pre) d[k] = pre[k];
    e.flujo = { tipo: tipo, paso: null, datos: d, conCalc: !!pre.conCalc };
    e.esperando = null;
    if (tipo === 'urgencia') T(out, 'Te pido 4 datos y lo marcamos como **urgente**. Si es grave, no esperes: llama al ' + CFG.flujos.urgencias.telefono + '.');
    else T(out, 'Perfecto. Te pido unos datos y le llega a ' + KB.empresa.responsable + ' para preparar tu presupuesto (por escrito, ' + KB.proceso.presupuesto_plazo + '). Puedes escribir «cancelar» cuando quieras.');
    siguientePaso(e, out);
  }

  function pasoPendiente(f) {
    var d = f.datos, pasos = PASOS[f.tipo];
    for (var i = 0; i < pasos.length; i++) {
      var p = pasos[i];
      if (f.tipo === 'presupuesto' && ((p === 'rol' && !CFG.flujos.presupuesto.pedirRol) || (p === 'localidad' && !CFG.flujos.presupuesto.pedirMunicipio))) continue;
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
      case 'rol': T(out, 'Gracias, ' + d.nombre + '. ¿Tú eres…?'); out.chips = ROLES.map(function (r) { return { etiqueta: r, accion: 'rol', valor: r }; }).concat([CH.cancelar]); break;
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
        d.nombre = nom; e.datos.nombre = nom; break;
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
        if (!d.telefono) { T(out, 'Necesito un teléfono para llamarte (9 cifras, por ejemplo «600 000 000»). Si es grave, llama tú directamente:'); A(out, [{ etiqueta: 'Llamar ahora · ' + CFG.flujos.urgencias.telefono, href: urlTelUrg(), estilo: 'tel' }], { estilo: 'urgente' }); out.chips = [CH.cancelar]; return; }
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
      ].concat(urg ? [{ etiqueta: 'Llamar ahora · ' + CFG.flujos.urgencias.telefono, href: urlTelUrg(), estilo: 'tel' }] : []),
      privacidad: true
    });
    out.chips = [{ etiqueta: urg ? 'Enviar aviso urgente' : 'Enviar solicitud', accion: 'enviar' }, { etiqueta: 'Corregir datos', accion: 'corregir' }, CH.cancelar];
  }


  /* ============================ SALUDO Y NOMBRE ============================ */
  var NO_NOMBRE = ['de', 'del', 'desde', 'en', 'y', 'e', 'o', 'que', 'para', 'por', 'con', 'el', 'la', 'los', 'las', 'un', 'una', 'mi', 'su', 'tu', 'yo', 'aqui', 'nuevo', 'nueva', 'muy', 'bastante',
    'necesito', 'quiero', 'tengo', 'queria', 'quisiera', 'busco', 'vivo', 'llamo', 'escribo', 'os', 'te', 'le', 'me', 'se', 'no', 'si', 'ya', 'otra', 'otro',
    'administrador', 'administradora', 'presidente', 'presidenta', 'vecino', 'vecina', 'propietario', 'propietaria', 'inquilino', 'inquilina', 'particular', 'cliente', 'clienta',
    'dueno', 'duena', 'encargado', 'encargada', 'conserje', 'portero', 'portera', 'socio', 'socia', 'urgente', 'hola', 'buenas', 'gracias', 'tambien', 'del', 'quien', 'alguien', 'sobre', 'como', 'pues', 'bueno', 'vale'];
  function palabraNombreValida(w) { return /^[\p{L}][\p{L}'-]{1,24}$/u.test(w) && NO_NOMBRE.indexOf(norm(w)) < 0; }
  function nombreValido(s) {
    var ps = String(s || '').trim().split(/\s+/).filter(Boolean);
    if (!ps.length || ps.length > 3 || !ps.every(palabraNombreValida)) return null;
    return capitalizar(ps.join(' ')).slice(0, 40);
  }
  /** Busca «me llamo X», «mi nombre es X» o «soy X» (al principio o tras un saludo/coma). → { nombre, antes, despues } */
  function extraerNombreLibre(texto) {
    var s = String(texto || '');
    var re = /(^|[\s,.;:!¡¿?])(me llamo|mi nombre es|soy)\s+([\p{L}][\p{L}'-]*)(?:\s+([\p{L}][\p{L}'-]*))?/iu;
    var m = s.match(re);
    if (!m) return null;
    var antes = s.slice(0, m.index + m[1].length);
    if (/^soy$/i.test(m[2]) && norm(antes) && !/[,.;:!¡¿?]\s*$/.test(antes) && !/^(hola|buenas|buenos dias|buenas tardes|buenas noches|hey|ey|que tal|holi|saludos)$/.test(norm(antes))) return null;
    if (!palabraNombreValida(m[3])) return null;
    var nombre = m[3], fin = m.index + m[0].length;
    if (m[4]) { if (palabraNombreValida(m[4])) nombre += ' ' + m[4]; else fin -= m[4].length; }
    return { nombre: capitalizar(nombre), antes: antes, despues: s.slice(fin) };
  }
  var RE_SALUDO_INI = /^\s*[¡!¿]*\s*(hola+|holi|buenas(?:\s+(?:tardes|noches|d[ií]as))?|buen(?:os)?\s+d[ií]as?|hey|ey|saludos|qu[eé]\s+tal)(?![\p{L}])[\s,.!¡¿?]*/iu;
  var RE_CORTESIA = /^\s*[¡!¿]*\s*(qu[eé] tal(?: est[aá]s)?|c[oó]mo est[aá]s|c[oó]mo va(?: todo)?|c[oó]mo andas|buenas(?: tardes| noches)?|buenos d[ií]as|qu[eé] hay)(?![\p{L}])[\s,.!¡¿?]*/iu;
  /** Analiza saludos y presentaciones: → { esSaludo, nombre, resto } (resto = lo que queda por responder). */
  function analizarSaludo(texto) {
    var s = String(texto || '').trim(), esSaludo = false, m = s.match(RE_SALUDO_INI);
    if (m) { esSaludo = true; s = s.slice(m[0].length); }
    for (var i = 0; i < 3; i++) { var c = s.match(RE_CORTESIA); if (!c) break; esSaludo = true; s = s.slice(c[0].length); }
    var nombre = null, nl = extraerNombreLibre(s);
    if (nl && (!norm(nl.antes) || esSaludo)) { nombre = nl.nombre; s = nl.despues; }
    else if (nl) nombre = nl.nombre;
    s = s.replace(/^[\s,.;:!¡¿?]*(y\s+)?/i, '');
    for (var j = 0; j < 2; j++) { var c2 = s.match(RE_CORTESIA); if (!c2) break; esSaludo = true; s = s.slice(c2[0].length); }
    s = s.replace(/^[\s,.;:!¡¿?]+/, '').trim();
    if (/^(encantad[oa]|un saludo|saludos)?[\s.!]*$/i.test(s)) s = '';
    return { esSaludo: esSaludo, nombre: nombre, resto: s };
  }
  function textoSaludo(e) { var nom = e && e.datos && e.datos.nombre; return nom ? CFG.respuestas.saludoConNombre.replace(/\{nombre\}/g, nom) : CFG.respuestas.saludoSinNombre; }
  function textoSaludoCorto(e) { var t = textoSaludo(e), i = t.indexOf('?'); return i > 0 ? t.slice(0, i + 1) : t; }
  function rSaludoUsuario(e, out) { e.esperando = null; T(out, textoSaludo(e)); out.chips = chipsInicio(); }

  /* ============================ CAPA LLM (contrato JSON) ============================ */
  var INTENTS = ['saludo', 'planes', 'calculo', 'urgencia', 'fuga', 'servicio', 'servicios', 'incidencias', 'presupuesto', 'zona', 'particular', 'contacto', 'humano', 'faq', 'gracias', 'adios', 'si', 'no', 'general', 'fallback'];
  var ACTIONS = { none: null, show_calculator: 'calculo', start_quote: 'presupuesto', show_urgency: 'urgencia', show_incidencias: 'incidencias', show_plans: 'planes', contact: 'contacto' };
  /** Valida la respuesta del proxy: { reply, intent, extracted:{name,viviendas,garajes,municipio,urgent}, action, servicio?, faq? } → objeto limpio o null. */
  function validarLLM(obj) {
    if (typeof obj === 'string') { try { obj = JSON.parse(obj); } catch (err) { return null; } }
    if (!obj || typeof obj !== 'object' || INTENTS.indexOf(obj.intent) < 0) return null;
    var x = obj.extracted && typeof obj.extracted === 'object' ? obj.extracted : {};
    var r = {
      reply: typeof obj.reply === 'string' ? obj.reply.slice(0, 800) : '',
      intent: obj.intent,
      action: Object.prototype.hasOwnProperty.call(ACTIONS, obj.action) ? obj.action : 'none',
      servicio: typeof obj.servicio === 'string' && servicioPorId(obj.servicio) ? obj.servicio : null,
      faq: typeof obj.faq === 'string' && KB.faqs[obj.faq] ? obj.faq : null,
      extracted: {
        name: x.name ? nombreValido(x.name) : null,
        viviendas: x.viviendas != null ? numeroValido(x.viviendas, 1) : null,
        garajes: x.garajes != null ? numeroValido(x.garajes, 0) : null,
        municipio: typeof x.municipio === 'string' && x.municipio.trim() ? x.municipio.trim().slice(0, 60) : null,
        urgent: x.urgent === true
      }
    };
    return r;
  }
  function importesPermitidos() {
    var s = [KB.condiciones.garaje_eur_plaza_mes, KB.urgencias.salida_fuera_horario_eur];
    KB.planes.forEach(function (p) { s.push(p.precio_vivienda_mes_eur, p.minimo_comunidad_eur, p.hora_oficial_eur); });
    return s.map(function (v) { return Math.round(v * 100); });
  }
  /** Texto libre del LLM: solo se muestra si no inventa importes, teléfonos, correos o enlaces y respeta el tuteo. */
  function replySegura(reply) {
    var r = String(reply || '').trim();
    if (!r || r.length > 700) return null;
    if (/\b(usted|ustedes|disculpe|indíqueme|indiqueme|desea usted)\b/i.test(r)) return null;
    var ok = importesPermitidos(), m = r.match(/\d+(?:[.,]\d{1,2})?\s*(?:€|euros?)/gi) || [];
    for (var i = 0; i < m.length; i++) { var v = Math.round(parseFloat(m[i].replace(',', '.')) * 100); if (ok.indexOf(v) < 0) return null; }
    var tels = r.match(/\b[6789]\d{2}[\s.]?\d{3}[\s.]?\d{3}\b/g) || [], ofi = [KB.empresa.telefono, CFG.flujos.urgencias.telefono].map(function (t) { return t.replace(/\D/g, ''); });
    for (var j = 0; j < tels.length; j++) if (ofi.indexOf(tels[j].replace(/\D/g, '')) < 0) return null;
    var mails = r.match(/[\w.+-]+@[\w-]+\.[\w.]+/g) || [];
    for (var k = 0; k < mails.length; k++) if (mails[k].toLowerCase() !== KB.empresa.email) return null;
    if (/https?:\/\/(?!(www\.)?hdmantenimiento\.com|wa\.me)/i.test(r)) return null;
    return r;
  }
  function fusionarLLM(llm, ent) {
    var x = llm.extracted;
    if (x.viviendas && !ent.viviendas) ent.viviendas = x.viviendas;
    if (x.garajes != null && ent.garajes == null) ent.garajes = x.garajes;
    if (x.municipio && !ent.municipio && !ent.fueraZona) { var mm = detectarMunicipio(x.municipio); if (mm) ent.municipio = mm; else if (!/^(malaga y alrededores|ninguno|desconocido|null)$/.test(norm(x.municipio))) ent.fueraZona = capitalizar(x.municipio); }
    if (x.urgent) ent.urgente = true;
  }
  function intencionDesdeLLM(llm, texto, ent) {
    var n = norm(texto), id = llm.intent;
    if (llm.extracted.urgent) id = 'urgencia';
    else if (ACTIONS[llm.action]) id = ACTIONS[llm.action];
    if (id === 'fallback') return null;
    if (id === 'general' || (id === 'faq' && !llm.faq)) { var rep = replySegura(llm.reply); return rep ? { id: 'general', reply: rep } : null; }
    var servicio = llm.servicio || (detectarServicio(texto) ? detectarServicio(texto).id : null);
    if (id === 'servicio' && !servicio) return null;
    var pl = planPorTexto(n);
    return { id: id, servicio: servicio, faq: llm.faq, precio: contiene(n, W.precio), plan: pl ? pl.id : null, entidades: ent };
  }
  /** ¿Merece la pena preguntar al LLM? (no durante pasos guiados, números esperados ni saludos simples) */
  function debeUsarLLM(estado, texto) {
    if (!CFG.llm.activo) return false;
    var f = estado && estado.flujo;
    if (f && !f.pausado && f.paso && f.paso !== 'resumen') return false;
    if (estado && ['calc_viv', 'calc_gar', 'fuga'].indexOf(estado.esperando) >= 0) return false;
    var s = analizarSaludo(texto);
    if ((s.esSaludo || s.nombre) && !s.resto) return false;
    return norm(texto).length >= 2;
  }
  /** Carga que se envía al proxy: turnos recientes + estado de la sesión. */
  function payloadLLM(estado, historial, texto) {
    estado = estado || crearEstado();
    var c = estado.calc && estado.calc.viviendas ? { viviendas: estado.calc.viviendas, garajes: estado.calc.garajes || 0, cuotas: textoCuotas({ viviendas: estado.calc.viviendas, garajes: estado.calc.garajes || 0 }) } : null;
    return {
      message: String(texto || '').slice(0, 1000),
      history: (historial || []).slice(-8).map(function (h) { return { role: h.de === 'yo' ? 'user' : 'assistant', content: String(h.texto || '').slice(0, 500) }; }),
      state: { clientName: (estado.datos && estado.datos.nombre) || null, lastCalculation: c, activeFlow: estado.flujo ? { tipo: estado.flujo.tipo, paso: estado.flujo.paso } : null, municipio: (estado.datos && estado.datos.localidad) || null }
    };
  }
  /** Llama al proxy con tiempo límite. Cualquier fallo → null (el motor local responde). */
  function llamarLLM(endpoint, payload, opts) {
    opts = opts || {};
    var f = opts.fetch || (typeof fetch !== 'undefined' ? fetch : null);
    if (!endpoint || !f) return Promise.resolve(null);
    var ms = opts.timeoutMs || CFG.llm.timeoutMs || 6000;
    var ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    return new Promise(function (resolver) {
      var hecho = false;
      function fin(v) { if (!hecho) { hecho = true; clearTimeout(t); resolver(v); } }
      var t = setTimeout(function () { if (ctl) ctl.abort(); fin(null); }, ms);
      Promise.resolve().then(function () {
        return f(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, body: JSON.stringify(payload), signal: ctl ? ctl.signal : undefined });
      }).then(function (r) { if (!r || !r.ok) return null; return r.json(); })
        .then(function (j) { fin(j ? validarLLM(j) : null); })
        .catch(function () { fin(null); });
    });
  }

  /* ============================ ENTRADA PRINCIPAL ============================ */
  var ACC_FLUJO = { rol: 1, tipo: 1, detalle_previo: 1 };


  /** En el resumen: ¿el texto pide enviar la solicitud/ficha? (sin negación) */
  function pideEnviarResumen(n) {
    if (!n || /^(no|ni)\b/.test(n) || /\b(no|nunca|tampoco|todavia no|aun no|espera|esperate)\b.*\b(envi|mand)/.test(n)) return false;
    var m = /^(?:(?:si|vale|ok|okey|claro|perfecto|venga|adelante|dale|por favor|pues|bueno)\s+)*(?:(?:quiero|queria|quisiera|puedes|podrias|puede|podemos)\s+)?(?:me\s+)?(enviar|envia|enviarla|enviarlo|enviala|envialo|envialas|envialos|enviamela|enviamelo|enviad|enviadla|enviadlo|mandar|manda|mandala|mandalo|mandad|mandadla|mandadlo|reenviar)(?:\s+(?:la|el|mi|esta|este|ya|todo))*?(?:\s+(solicitud|ficha|resumen|aviso|formulario|datos|mensaje))?(?:\s+(?:ya|por favor|gracias|ahora))*$/;
    var x = n.match(m);
    if (!x) return false;
    var v = x[1];
    if (!x[2] && /^(envia|manda|enviad|mandad|mandar)$/.test(v)) return false;
    return true;
  }

  function chipsResumen(f) {
    var urg = f && f.tipo === 'urgencia';
    return [{ etiqueta: urg ? 'Enviar aviso urgente' : 'Enviar solicitud', accion: 'enviar' }, { etiqueta: 'Corregir datos', accion: 'corregir' }, CH.cancelar];
  }

  /** Vuelve a mostrar el resumen (sin perder datos). */
  function volverAlResumen(e, out, aviso) {
    if (aviso) T(out, aviso);
    e.flujo.pausado = false;
    return resumen(e, out);
  }

  /**
   * responder(estado, entrada) → { estado, mensajes, chips }
   * entrada: texto libre (string) o { accion, valor, texto }.
   * Mensajes: { tipo: 'texto'|'planes'|'calculo'|'servicios'|'acciones'|'resumen', ... }
   */
  function responder(estadoPrevio, entrada) {
    var e = clonar(estadoPrevio || crearEstado());
    var out = { msgs: [], chips: [] };
    var accion = null, valor = null, texto = '', llm = null;
    if (typeof entrada === 'string') texto = entrada; else if (entrada) { accion = entrada.accion || null; valor = entrada.valor == null ? null : entrada.valor; texto = entrada.texto || ''; llm = entrada.llm ? validarLLM(entrada.llm) : null; }
    texto = String(texto).slice(0, 1000);
    var enResumen = !!(e.flujo && e.flujo.paso === 'resumen');
    procesar(e, out, accion, valor, texto, accion ? null : llm);
    // Tras otra pregunta en el resumen: se conserva la solicitud y se ofrece enviarla o corregirla.
    if (enResumen && e.flujo && e.flujo.paso === 'resumen' && !out.enviarSolicitud) {
      e.flujo.pausado = false;
      var cr = chipsResumen(e.flujo);
      out.chips = cr.concat(out.chips.filter(function (c) { return !cr.some(function (k) { return k.etiqueta === c.etiqueta; }); })).slice(0, 8);
    }
    if (!out.chips.length) out.chips = chipsInicio();
    if (e.flujo && e.flujo.pausado && e.flujo.paso !== 'resumen' && !out.chips.some(function (c) { return c.accion === 'continuar'; })) out.chips = [CH.seguir].concat(out.chips).slice(0, 8);
    e.chips = out.chips;
    if (e.datos && e.datos.nombre) e.nombreCliente = e.datos.nombre;
    return { estado: e, mensajes: out.msgs, chips: out.chips, fuente: out.fuente || 'local', enviarSolicitud: !!out.enviarSolicitud };
  }

  function procesar(e, out, accion, valor, texto, llm) {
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
        if (urg) A(out, [{ etiqueta: 'Llamar ahora · ' + CFG.flujos.urgencias.telefono, href: urlTelUrg(), estilo: 'tel' }], { estilo: 'urgente' });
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
    if (accion === 'continuar' && e.flujo && e.flujo.paso === 'resumen') return volverAlResumen(e, out, 'Aquí tienes otra vez tu solicitud.');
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
      if (pideEnviarResumen(n)) {
        if (pasoPendiente(e.flujo)) { T(out, 'Antes de enviarla necesito completar algún dato.'); e.flujo.pausado = false; return siguientePaso(e, out); }
        e.flujo.pausado = false;
        out.enviarSolicitud = true;
        out.chips = chipsResumen(e.flujo);
        return;
      }
      if (/^(ver |mostrar |repite |repetir |volver a |vuelve a )?(el |mi |la )?(resumen|solicitud|ficha)$/.test(n) || /^(volver|vuelve)( al| a la| a mi)? (resumen|solicitud|ficha)$/.test(n)) return volverAlResumen(e, out, 'Aquí tienes otra vez tu solicitud.');
      // otra pregunta: se responde con normalidad y al final se vuelven a ofrecer las opciones del resumen
      e.flujo.pausado = false;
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
      case 'enviar':
        if (e.flujo && e.flujo.paso === 'resumen') {
          if (pasoPendiente(e.flujo)) { T(out, 'Antes de enviarla necesito completar algún dato.'); e.flujo.pausado = false; return siguientePaso(e, out); }
          e.flujo.pausado = false; out.enviarSolicitud = true; out.chips = chipsResumen(e.flujo); return;
        }
        if (e.flujo) { T(out, 'Todavía faltan datos de tu solicitud. Seguimos:'); e.flujo.pausado = false; return siguientePaso(e, out); }
        T(out, 'Para enviar una solicitud, primero la preparamos juntos. ¿Empezamos?'); out.chips = [CH.pres]; return;
    }

    // --- texto libre
    var esperaNum = ['calc_viv', 'calc_gar', 'fuga'].indexOf(e.esperando) >= 0;
    var sal = analizarSaludo(texto);
    if (sal.nombre) e.datos.nombre = sal.nombre;
    else if (llm && llm.extracted.name) e.datos.nombre = llm.extracted.name;
    if (!esperaNum && (sal.esSaludo || sal.nombre) && !sal.resto) return rSaludoUsuario(e, out);
    if (!esperaNum && sal.resto && (sal.esSaludo || sal.nombre) && norm(sal.resto) !== n) {
      T(out, sal.esSaludo ? textoSaludoCorto(e) : 'Encantado de conocerte, ' + e.datos.nombre + '.');
      texto = sal.resto; n = norm(texto);
    }
    if (llm && llm.intent === 'saludo' && !llm.extracted.urgent && !esperaNum) return rSaludoUsuario(e, out);
    var ent = extraer(texto);
    if (llm) fusionarLLM(llm, ent);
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

    var it = null;
    if (llm) { it = intencionDesdeLLM(llm, texto, ent); if (it) out.fuente = 'llm'; }
    if (!it) it = detectarIntencion(texto);
    if (it.id === 'urgencia' && !ent.urgente && !e.datos.pendienteDetalle) e.datos.pendienteDetalle = texto.trim().slice(0, 300);
    if (it.id !== 'fallback') e.fallos = 0;
    if (ent.municipio && ent.municipio !== 'Alhaurín' && ['calculo', 'planes', 'servicio', 'servicios'].indexOf(it.id) >= 0) T(out, 'Sí, trabajamos en **' + ent.municipio + '**.');
    switch (it.id) {
      case 'vacio': out.chips = e.chips && e.chips.length ? e.chips : chipsInicio(); return;
      case 'urgencia': e.datos.pendienteDetalle = texto.trim().slice(0, 300); return rUrgencia(e, out, texto);
      case 'saludo': return rSaludoUsuario(e, out);
      case 'general': T(out, it.reply); out.chips = chipsInicio(); return;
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

  API = {
    KB: KB, ENDPOINT: API.ENDPOINT, ROLES: ROLES,
    norm: norm, lev: lev, contiene: contiene, euros: euros,
    extraer: extraer, extraerTelefono: extraerTelefono, extraerEmail: extraerEmail, extraerViviendas: extraerViviendas, extraerGarajes: extraerGarajes,
    detectarMunicipio: detectarMunicipio, detectarFueraZona: detectarFueraZona, detectarServicio: detectarServicio, detectarIntencion: detectarIntencion,
    calcularCuotas: calcularCuotas, textoCuotas: textoCuotas,
    resolverEnlace: resolverEnlace, urlWhatsApp: urlWhatsApp, textoWhatsApp: textoWhatsApp, payloadFormSubmit: payloadFormSubmit,
    crearEstado: crearEstado, responder: responder,
    configPorDefecto: configPorDefecto, aplicarConfig: aplicarConfig, configActual: configActual,
    analizarSaludo: analizarSaludo, extraerNombreLibre: extraerNombreLibre, textoSaludo: textoSaludo,
    validarLLM: validarLLM, replySegura: replySegura, debeUsarLLM: debeUsarLLM, payloadLLM: payloadLLM, llamarLLM: llamarLLM, INTENTS: INTENTS
  };
  return API;
});
