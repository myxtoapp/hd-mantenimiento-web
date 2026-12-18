/* HD · panel privado del asistente. La contraseña la comprueba el servidor (chatbot-llm-proxy/server.mjs);
   aquí no hay credenciales. La sesión es un token firmado guardado solo en sessionStorage. */
(function () {
  'use strict';
  var E = window.HDChatEngine;
  var CONF = window.HD_CHATBOT_CONFIG || {};
  var LOCAL = /^(127\.0\.0\.1|localhost|\[::1\])$/.test(location.hostname);
  var API = (CONF.adminEndpoint || (CONF.llmEndpoint ? CONF.llmEndpoint.replace(/\/api\/chat\/?$/, '') : '') || (LOCAL ? 'http://127.0.0.1:8788' : '')).replace(/\/$/, '');
  var CLAVE_TOKEN = 'hd_admin_token';
  var $ = function (id) { return document.getElementById(id); };
  var datos = null; // { config, defaults, promptPorDefecto, proveedores, estado }

  function token() { try { return sessionStorage.getItem(CLAVE_TOKEN); } catch (e) { return null; } }
  function api(metodo, ruta, cuerpo) {
    var h = { 'Content-Type': 'application/json', Accept: 'application/json' };
    if (token()) h.Authorization = 'Bearer ' + token();
    return fetch(API + ruta, { method: metodo, headers: h, body: cuerpo ? JSON.stringify(cuerpo) : undefined })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, j: j }; }); });
  }
  function msg(el, texto, tipo, lista) {
    el.className = 'adm-msg ' + (tipo || ''); el.textContent = texto || '';
    if (lista && lista.length) { var ul = document.createElement('ul'); lista.forEach(function (x) { var li = document.createElement('li'); li.textContent = x; ul.appendChild(li); }); el.appendChild(ul); }
  }
  function mostrarPanel(si) { $('adm-login').hidden = si; $('adm-panel').hidden = !si; $('adm-salir').hidden = !si; }

  /* ---------- formulario ---------- */
  var ETQ_SERV = { fontaneria: 'Fontanería y desatascos', electricidad: 'Electricidad', cerrajeria: 'Cerrajería', albanileria: 'Albañilería y humedades', pintura: 'Pintura', cubiertas: 'Cubiertas y terrazas', otros_arreglos: 'Pequeñas obras y reparaciones' };
  var ETQ_FAQ = { horario: 'Horario', urgencias: 'Urgencias', factura: 'Factura', presupuesto_previo: 'Presupuesto previo', permanencia: 'Permanencia', garaje: 'Garaje', desplazamiento: 'Desplazamiento', no_incluye: 'Qué no incluye', material: 'Material', varias_comunidades: 'Varias comunidades', iva: 'IVA', proceso: 'Cómo trabajamos' };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function campo(ruta, etiqueta, tipo, extra) {
    extra = extra || {};
    var id = 'c-' + ruta.replace(/[^a-z0-9]/gi, '-');
    var cls = 'adm-campo' + (extra.ancho ? ' ancho' : '');
    if (tipo === 'check') return '<label class="adm-check ' + (extra.ancho ? 'ancho' : '') + '"><input type="checkbox" id="' + id + '" data-ruta="' + ruta + '" data-tipo="bool"> ' + esc(etiqueta) + '</label>';
    var ctrl;
    if (tipo === 'textarea') ctrl = '<textarea id="' + id + '" data-ruta="' + ruta + '"' + (extra.largo ? ' class="adm-largo"' : '') + '></textarea>';
    else if (tipo === 'select') ctrl = '<select id="' + id + '" data-ruta="' + ruta + '">' + extra.opciones.map(function (o) { return '<option value="' + esc(o) + '">' + esc(o) + '</option>'; }).join('') + '</select>';
    else ctrl = '<input id="' + id + '" data-ruta="' + ruta + '" type="' + (tipo === 'num' ? 'number' : 'text') + '"' + (tipo === 'num' ? ' data-tipo="num" step="' + (extra.step || 'any') + '" min="' + (extra.min != null ? extra.min : 0) + '"' : '') + '>';
    return '<div class="' + cls + '"><label for="' + id + '">' + esc(etiqueta) + '</label>' + ctrl + (extra.ayuda ? '<small>' + esc(extra.ayuda) + '</small>' : '') + '</div>';
  }
  function seccion(titulo, intro, cuerpo) { return '<section class="adm-sec"><h2>' + esc(titulo) + '</h2><p>' + esc(intro) + '</p>' + cuerpo + '</section>'; }
  function construir(cfg) {
    var h = '';
    h += seccion('1 · Respuestas predefinidas y tono', 'Textos que usa el asistente. El tuteo es obligatorio: ningún texto puede usar «usted».',
      '<div class="adm-grid">' + campo('respuestas.bienvenida', 'Saludo inicial (al abrir el chat)', 'textarea', { ancho: true }) +
      campo('respuestas.saludoConNombre', 'Saludo con nombre', 'text', { ayuda: 'Usa {nombre}. Ej.: Hola {nombre}, ¿cómo estás? ¿En qué puedo ayudarte?' }) +
      campo('respuestas.saludoSinNombre', 'Saludo sin nombre', 'text') +
      campo('respuestas.tuteo', 'Tuteo obligatorio', 'check', { ancho: true }) +
      campo('respuestas.fallback', 'Mensaje cuando no entiende', 'textarea', { ancho: true }) + '</div>' +
      '<h3 class="adm-sub">Servicios</h3><div class="adm-grid">' + Object.keys(cfg.respuestas.servicios).map(function (k) { return campo('respuestas.servicios.' + k, ETQ_SERV[k] || k, 'textarea'); }).join('') + '</div>' +
      '<h3 class="adm-sub">Preguntas frecuentes</h3><div class="adm-grid">' + Object.keys(cfg.respuestas.faqs).map(function (k) { return campo('respuestas.faqs.' + k, ETQ_FAQ[k] || k, 'textarea'); }).join('') + '</div>');
    h += seccion('2 · Flujos', 'Activa o desactiva cada flujo y edita sus textos y destinos. Si desactivas uno, el chat ofrece llamar, WhatsApp o correo.',
      '<h3 class="adm-sub">Urgencias</h3><div class="adm-grid">' + campo('flujos.urgencias.activo', 'Flujo de urgencias activo', 'check', { ancho: true }) +
      campo('flujos.urgencias.telefono', 'Teléfono de urgencias', 'text') + campo('flujos.urgencias.mensajeWhatsApp', 'Inicio del WhatsApp urgente', 'text') +
      campo('flujos.urgencias.texto', 'Texto de condiciones de urgencias', 'textarea', { ancho: true }) + '</div>' +
      '<h3 class="adm-sub">Portal de incidencias</h3><div class="adm-grid">' + campo('flujos.incidencias.activo', 'Explicar el portal de incidencias', 'check', { ancho: true }) +
      campo('flujos.incidencias.texto', 'Texto', 'textarea', { ancho: true }) + campo('flujos.incidencias.url', 'URL del portal', 'text', { ayuda: 'Ruta de la web (incidencias/) o enlace https://' }) + '</div>' +
      '<h3 class="adm-sub">Solicitud de presupuesto</h3><div class="adm-grid">' + campo('flujos.presupuesto.activo', 'Flujo de presupuesto activo', 'check', { ancho: true }) +
      campo('flujos.presupuesto.pedirRol', 'Preguntar si es administrador, presidente o vecino', 'check') + campo('flujos.presupuesto.pedirMunicipio', 'Preguntar el municipio', 'check') +
      campo('flujos.presupuesto.emailFormSubmit', 'Correo de FormSubmit (recibe las solicitudes)', 'text') + campo('flujos.presupuesto.whatsapp', 'WhatsApp (34 + número)', 'text') + '</div>');
    h += seccion('3 · Calculadora de cuotas', 'Precios por vivienda y mes, mínimos mensuales por comunidad y suplemento de garaje. El chat calcula siempre con estos valores.',
      '<div class="adm-planes">' + cfg.calculadora.planes.map(function (p, i) {
        return '<div class="adm-plan"><h3>' + esc(p.nombre) + '</h3>' + campo('calculadora.planes.' + i + '.precioVivienda', 'Precio por vivienda/mes (€)', 'num', { step: '0.01' }) + campo('calculadora.planes.' + i + '.minimo', 'Mínimo mensual por comunidad (€)', 'num', { step: '1' }) + '</div>';
      }).join('') + '</div><div class="adm-grid" style="margin-top:12px">' + campo('calculadora.garajePlaza', 'Suplemento garaje por plaza/mes (€)', 'num', { step: '0.01' }) + campo('calculadora.etiquetaIva', 'Etiqueta de IVA', 'text') + '</div>' +
      '<div class="adm-demo" id="adm-demo"></div>');
    h += seccion('4 · Modelo de lenguaje (LLM)', 'Parámetros del modelo. La clave del proveedor no se gestiona aquí: va solo en el fichero .env del servidor.',
      '<div class="adm-grid">' + campo('llm.activo', 'Usar el modelo de lenguaje (si está desactivado o falla, responde el motor local)', 'check', { ancho: true }) +
      campo('llm.proveedor', 'Proveedor', 'select', { opciones: datos.proveedores }) + campo('llm.modelo', 'Modelo', 'text', { ayuda: 'Vacío = modelo por defecto del proveedor' }) +
      campo('llm.temperatura', 'Temperatura (0–2)', 'num', { step: '0.1' }) + campo('llm.maxTokens', 'max_tokens', 'num', { step: '1', min: 50 }) + campo('llm.timeoutMs', 'Tiempo límite (ms)', 'num', { step: '100', min: 1000 }) +
      campo('llm.systemPrompt', 'System prompt (vacío = el de por defecto, que incluye los datos del catálogo)', 'textarea', { ancho: true, largo: true, ayuda: 'Marcadores: {DATOS}, {SALUDO_CON_NOMBRE}, {SALUDO_SIN_NOMBRE}' }) + '</div>');
    $('adm-config').innerHTML = h;
    var sp = $('c-llm-systemPrompt'); if (sp) sp.placeholder = datos.promptPorDefecto;
    $('adm-config').addEventListener('input', demo);
  }
  function leerRuta(o, ruta) { return ruta.split('.').reduce(function (a, k) { return a == null ? a : a[k]; }, o); }
  function ponerRuta(o, ruta, v) { var ks = ruta.split('.'), a = o; for (var i = 0; i < ks.length - 1; i++) a = a[ks[i]]; a[ks[ks.length - 1]] = v; }
  function rellenar(cfg) {
    document.querySelectorAll('[data-ruta]').forEach(function (el) {
      var v = leerRuta(cfg, el.getAttribute('data-ruta'));
      if (el.getAttribute('data-tipo') === 'bool') el.checked = !!v; else el.value = v == null ? '' : v;
    });
    demo();
  }
  function recoger() {
    var c = JSON.parse(JSON.stringify(datos.config));
    document.querySelectorAll('[data-ruta]').forEach(function (el) {
      var t = el.getAttribute('data-tipo'), v = t === 'bool' ? el.checked : t === 'num' ? Number(String(el.value).replace(',', '.')) : el.value;
      ponerRuta(c, el.getAttribute('data-ruta'), v);
    });
    return c;
  }
  function demo() {
    var d = $('adm-demo'); if (!d || !E) return;
    try {
      var c = recoger(); E.aplicarConfig(c);
      d.textContent = 'Vista previa · 30 viviendas y 10 plazas: ' + E.textoCuotas({ viviendas: 30, garajes: 10 });
    } catch (e) { d.textContent = ''; }
  }
  function estado() {
    var s = datos.estado || {};
    $('adm-estado').innerHTML = '<span class="adm-chip">Servidor: <b>' + esc(API) + '</b></span>' +
      '<span class="adm-chip">Clave del LLM en el servidor: <b>' + (s.claveLLMConfigurada ? 'configurada' : 'no configurada') + '</b></span>' +
      (s.modoSimulado ? '<span class="adm-chip"><b>Modo simulado</b> (--mock-llm)</span>' : '');
  }

  /* ---------- acciones ---------- */
  function cargar() {
    return api('GET', '/api/admin/config').then(function (r) {
      if (r.status === 401) { try { sessionStorage.removeItem(CLAVE_TOKEN); } catch (e) { /* nada */ } mostrarPanel(false); return; }
      if (r.status !== 200) { msg($('adm-login-msg'), 'No se ha podido cargar la configuración.', 'mal'); return; }
      datos = r.j; mostrarPanel(true); construir(datos.config); rellenar(datos.config); estado();
    }).catch(function () { mostrarPanel(false); msg($('adm-login-msg'), 'No se puede conectar con el servidor del asistente (' + API + ').', 'mal'); });
  }
  function guardar(cfg, texto) {
    msg($('adm-msg'), 'Guardando…');
    return api('PUT', '/api/admin/config', { config: cfg }).then(function (r) {
      if (r.status === 200) { datos.config = r.j.config; rellenar(datos.config); msg($('adm-msg'), texto || 'Cambios guardados. El chat de la web ya usa la nueva configuración.', 'ok'); }
      else if (r.status === 401) { msg($('adm-msg'), 'La sesión ha caducado. Vuelve a entrar.', 'mal'); mostrarPanel(false); }
      else msg($('adm-msg'), 'No se ha guardado. Revisa:', 'mal', r.j.errores || [r.j.error || 'error']);
    }).catch(function () { msg($('adm-msg'), 'No se puede conectar con el servidor.', 'mal'); });
  }
  $('adm-form-login').addEventListener('submit', function (ev) {
    ev.preventDefault();
    var p = $('adm-pass');
    api('POST', '/api/admin/login', { password: p.value }).then(function (r) {
      p.value = '';
      if (r.status === 200 && r.j.token) { try { sessionStorage.setItem(CLAVE_TOKEN, r.j.token); } catch (e) { /* nada */ } msg($('adm-login-msg'), ''); cargar(); }
      else msg($('adm-login-msg'), r.status === 429 ? 'Demasiados intentos. Espera unos minutos.' : 'Contraseña incorrecta.', 'mal');
    }).catch(function () { msg($('adm-login-msg'), 'No se puede conectar con el servidor del asistente (' + API + ').', 'mal'); });
  });
  $('adm-salir').addEventListener('click', function () {
    api('POST', '/api/admin/logout').then(function () { try { sessionStorage.removeItem(CLAVE_TOKEN); } catch (e) { /* nada */ } mostrarPanel(false); });
  });
  $('adm-guardar').addEventListener('click', function () { guardar(recoger()); });
  $('adm-restaurar').addEventListener('click', function () {
    if (!window.confirm('¿Restaurar todos los valores por defecto? Se sobrescribe la configuración guardada.')) return;
    guardar(JSON.parse(JSON.stringify(datos.defaults)), 'Valores por defecto restaurados y guardados.');
  });
  $('adm-exportar').addEventListener('click', function () {
    var blob = new Blob([JSON.stringify(recoger(), null, 2)], { type: 'application/json' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = 'hd-asistente-config-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  });
  $('adm-importar').addEventListener('change', function (ev) {
    var f = ev.target.files && ev.target.files[0]; if (!f) return;
    f.text().then(function (t) {
      var c = JSON.parse(t);
      if (!c || typeof c !== 'object' || !c.respuestas || !c.calculadora) throw new Error('formato');
      rellenar(c); msg($('adm-msg'), 'Copia importada en el formulario. Revísala y pulsa «Guardar cambios».', 'ok');
    }).catch(function () { msg($('adm-msg'), 'El fichero no es una copia válida del asistente.', 'mal'); })
      .then(function () { ev.target.value = ''; });
  });

  if (!API) { msg($('adm-login-msg'), 'Falta configurar la dirección del servidor del asistente (HD_CHATBOT_CONFIG.adminEndpoint en js/config.js).', 'mal'); return; }
  if (token()) cargar(); else mostrarPanel(false);
})();
