/* HD Mantenimiento · Asistente web (interfaz)
   Necesita js/chatbot-engine.js cargado antes. Sin dependencias externas.
   - Capa LLM opcional: window.HD_CHATBOT_CONFIG.llmEndpoint (en local se detecta http://127.0.0.1:8788/api/chat).
     Si no hay proxy o falla, responde el motor local. Las cifras (calculadora) las calcula siempre el motor.
   - Configuración pública editable desde el panel (GET /api/config).
   - Guarda la conversación y el nombre del cliente en sessionStorage. */
(function () {
  'use strict';
  var E = window.HDChatEngine;
  if (!E || document.getElementById('hdc')) return;

  var yo = document.currentScript || document.querySelector('script[src*="chatbot-ui.js"]');
  var RAIZ = yo ? new URL('../', yo.src).href : new URL('./', location.href).href;
  var aqui = location.href.split('#')[0].split('?')[0];
  var EN_PORTADA = aqui === RAIZ || aqui === RAIZ + 'index.html';
  var CTX = { raiz: RAIZ, enPortada: EN_PORTADA };
  var CLAVE = 'hd_asistente_v1', CLAVE_NOMBRE = 'hd_asistente_nombre', CLAVE_CFG = 'hd_asistente_cfg';
  var MAX_HIST = 120;

  /* ---------- endpoints (proxy LLM + configuración pública) ---------- */
  var CONF = window.HD_CHATBOT_CONFIG || {};
  var LOCAL = /^(127\.0\.0\.1|localhost|\[::1\])$/.test(location.hostname);
  var PROXY_LOCAL = 'http://127.0.0.1:8788';
  var LLM_URL = CONF.llmEndpoint || (LOCAL ? PROXY_LOCAL + '/api/chat' : '');
  var CFG_URL = CONF.configEndpoint || (CONF.llmEndpoint ? CONF.llmEndpoint.replace(/\/api\/chat\/?$/, '/api/config') : (LOCAL ? PROXY_LOCAL + '/api/config' : ''));
  var llmDisponible = !!LLM_URL;

  try { var cfgGuardada = JSON.parse(sessionStorage.getItem(CLAVE_CFG) || 'null'); if (cfgGuardada) E.aplicarConfig(cfgGuardada); } catch (err) { /* nada */ }
  function cargarConfigRemota() {
    if (!CFG_URL || !window.fetch) return;
    var ctl = window.AbortController ? new AbortController() : null, t = setTimeout(function () { if (ctl) ctl.abort(); }, 3500);
    fetch(CFG_URL, { headers: { Accept: 'application/json' }, signal: ctl ? ctl.signal : undefined })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (cfg) {
        clearTimeout(t);
        if (!cfg || typeof cfg !== 'object') return;
        E.aplicarConfig(cfg);
        llmDisponible = !!LLM_URL && cfg.llmEnabled !== false;
        try { sessionStorage.setItem(CLAVE_CFG, JSON.stringify(cfg)); } catch (err) { /* nada */ }
      })
      .catch(function () { clearTimeout(t); });
  }
  cargarConfigRemota();

  var ICO = {
    chat: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.2 3.6c-.5.4-1.3.1-1.3-.6V16A2.5 2.5 0 0 1 4 13.5v-8Z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><circle cx="8.5" cy="9.6" r="1.2" fill="currentColor"/><circle cx="12" cy="9.6" r="1.2" fill="currentColor"/><circle cx="15.5" cy="9.6" r="1.2" fill="currentColor"/></svg>',
    x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
    reset: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3M4.5 4v3.5H8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    send: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12 20 4l-5 16-3.2-6.8L4 12Z" fill="currentColor"/></svg>',
    check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.2 4L19 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };

  /* ---------- estado y persistencia ---------- */
  var mem = cargar();
  function cargar() {
    var m = null;
    try { var j = JSON.parse(sessionStorage.getItem(CLAVE) || 'null'); if (j && j.estado && Array.isArray(j.hist)) m = j; } catch (err) { /* sin sessionStorage */ }
    m = m || { estado: E.crearEstado(), hist: [], abierto: false, chips: [] };
    try { var nom = sessionStorage.getItem(CLAVE_NOMBRE); if (nom && !m.estado.datos.nombre) m.estado.datos.nombre = nom; } catch (err) { /* nada */ }
    return m;
  }
  function guardar() {
    if (mem.hist.length > MAX_HIST) mem.hist = mem.hist.slice(-MAX_HIST);
    try {
      sessionStorage.setItem(CLAVE, JSON.stringify(mem));
      if (mem.estado.datos && mem.estado.datos.nombre) sessionStorage.setItem(CLAVE_NOMBRE, mem.estado.datos.nombre);
    } catch (err) { /* lleno o bloqueado */ }
  }

  /* ---------- DOM ---------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fmt(s) { return esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>'); }
  function el(tag, cls, html) { var n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; }

  var raiz = el('div', 'hdc'); raiz.id = 'hdc';
  raiz.innerHTML =
    '<button type="button" class="hdc-lanzador" aria-label="Abrir el asistente de HD Mantenimiento" aria-expanded="false" aria-controls="hdc-panel">' + ICO.chat + '<span class="hdc-lanzador-txt">¿Te ayudo?</span></button>' +
    '<section class="hdc-panel" id="hdc-panel" role="dialog" aria-modal="false" aria-labelledby="hdc-titulo" hidden>' +
      '<header class="hdc-cab">' +
        '<span class="hdc-avatar"><img src="' + esc(RAIZ) + 'img/pala-negativo.svg" alt="" width="18" height="26"></span>' +
        '<div class="hdc-cab-txt"><h2 id="hdc-titulo">Asistente HD · 24/7</h2><p><span class="hdc-en-linea"></span>Asistente virtual de HD</p></div>' +
        '<button type="button" class="hdc-ico-btn hdc-reset" aria-label="Empezar de nuevo" title="Empezar de nuevo">' + ICO.reset + '</button>' +
        '<button type="button" class="hdc-ico-btn hdc-cerrar" aria-label="Cerrar el asistente" title="Cerrar">' + ICO.x + '</button>' +
      '</header>' +
      '<div class="hdc-log" role="log" aria-live="polite" aria-relevant="additions" tabindex="-1"></div>' +
      '<div class="hdc-chips" role="group" aria-label="Respuestas rápidas"></div>' +
      '<form class="hdc-form" autocomplete="off"><label class="hdc-sr" for="hdc-input">Escribe tu mensaje</label>' +
        '<input id="hdc-input" class="hdc-input" type="text" maxlength="600" placeholder="Escribe tu pregunta…" enterkeyhint="send">' +
        '<button type="submit" class="hdc-enviar" aria-label="Enviar mensaje">' + ICO.send + '</button></form>' +
      '<p class="hdc-pie">Respuestas automáticas. Urgencias: <a class="hdc-tel-pie" href="tel:+34605455659">605 455 659</a></p>' +
    '</section>';
  document.body.appendChild(raiz);

  var lanzador = raiz.querySelector('.hdc-lanzador'), panel = raiz.querySelector('.hdc-panel'), log = raiz.querySelector('.hdc-log'),
      chipsBox = raiz.querySelector('.hdc-chips'), form = raiz.querySelector('.hdc-form'), input = raiz.querySelector('.hdc-input');

  function ajustarBarra() {
    var b = document.querySelector('.barra-movil'), h = 0;
    if (b && getComputedStyle(b).display !== 'none') h = Math.ceil(b.getBoundingClientRect().height);
    raiz.style.setProperty('--hdc-barra', h + 'px');
  }
  ajustarBarra(); window.addEventListener('resize', ajustarBarra);

  /* Mientras el aviso de cookies está visible, el asistente (botón y panel) se coloca por encima de él,
     para que no tape el campo de texto, el botón de enviar ni el botón de abrir. El aviso sigue disponible. */
  function ajustarCookies() {
    var b = document.querySelector('.cookies-banner'), h = 0;
    if (b && getComputedStyle(b).display !== 'none') {
      var r = b.getBoundingClientRect();
      if (r.height > 0) h = Math.max(0, Math.ceil(window.innerHeight - r.top)) + 10;
    }
    raiz.style.setProperty('--hdc-cookies', h + 'px');
  }
  ajustarCookies();
  window.addEventListener('resize', ajustarCookies);
  if (window.MutationObserver && document.body) {
    var bannerVisto = null;
    new MutationObserver(function () {
      var b = document.querySelector('.cookies-banner');
      if (b && b !== bannerVisto && window.ResizeObserver) { bannerVisto = b; new ResizeObserver(ajustarCookies).observe(b); }
      ajustarCookies();
    }).observe(document.body, { childList: true });
  }
  document.addEventListener('DOMContentLoaded', ajustarCookies);
  window.addEventListener('load', ajustarCookies);

  /* ---------- pintar mensajes ---------- */
  function boton(a) {
    var n;
    if (a.href || a.enlace) {
      n = el('a', 'hdc-btn hdc-btn-' + (a.estilo || 'sec'));
      n.href = a.href || E.resolverEnlace(a.enlace, CTX);
      if (a.externo || /^https?:/.test(a.href || '')) { n.target = '_blank'; n.rel = 'noopener'; }
      if (a.enlace && EN_PORTADA && n.getAttribute('href').charAt(0) === '#') n.addEventListener('click', function () { if (window.matchMedia('(max-width: 599px)').matches) abrir(false); });
    } else {
      n = el('button', 'hdc-btn hdc-btn-' + (a.estilo || 'sec')); n.type = 'button';
      n.addEventListener('click', function () { pulsar(a); });
    }
    n.textContent = a.etiqueta;
    return n;
  }
  function filaBotones(acciones) { var f = el('div', 'hdc-acciones'); (acciones || []).forEach(function (a) { f.appendChild(boton(a)); }); return f; }

  function pintar(item) {
    var m = item.m, fila = el('div', 'hdc-fila hdc-' + (item.de === 'yo' ? 'yo' : 'bot'));
    if (item.fuente) fila.setAttribute('data-fuente', item.fuente);
    var iva = m.iva || 'sin IVA', b;
    switch (m.tipo) {
      case 'texto': b = el('div', 'hdc-burbuja', fmt(m.texto)); break;
      case 'planes':
        b = el('div', 'hdc-tarjeta hdc-planes');
        var g = el('div', 'hdc-planes-grid');
        m.planes.forEach(function (p) {
          var c = el('div', 'hdc-plan' + (p.destacado ? ' hdc-plan-dest' : '') + (p.elegido ? ' hdc-plan-elegido' : ''));
          c.innerHTML = (p.destacado ? '<span class="hdc-cinta">' + esc(p.destacado) + '</span>' : '') + '<h3>' + esc(p.nombre) + '</h3>' +
            '<p class="hdc-precio"><b>' + esc(p.precio) + '</b> /vivienda al mes<small>' + esc(iva.charAt(0).toUpperCase() + iva.slice(1)) + ' · mínimo ' + esc(p.minimo) + '</small></p>' +
            '<ul>' + p.incluye.map(function (i) { return '<li>' + ICO.check + esc(i) + '</li>'; }).join('') + '</ul>';
          g.appendChild(c);
        });
        b.appendChild(g);
        b.appendChild(el('div', 'hdc-comun', '<b>En los tres planes</b><ul>' + m.comun.map(function (i) { return '<li>' + ICO.check + esc(i) + '</li>'; }).join('') + '</ul>'));
        b.appendChild(el('p', 'hdc-nota', esc(m.nota)));
        break;
      case 'calculo':
        b = el('div', 'hdc-tarjeta hdc-calc');
        b.appendChild(el('div', 'hdc-calc-cab', '<span>Cuota orientativa</span><b>' + esc(m.viviendas) + ' viv.' + (m.garajes ? ' · ' + esc(m.garajes) + ' plazas' : '') + '</b>'));
        var t = el('table', 'hdc-tabla');
        t.innerHTML = '<caption class="hdc-sr">Cuota orientativa al mes por plan, ' + esc(iva) + '</caption><thead><tr><th scope="col">Plan</th><th scope="col">Al mes</th></tr></thead><tbody>' +
          m.filas.map(function (f) {
            return '<tr' + (f.destacado ? ' class="hdc-dest"' : '') + '><th scope="row">' + esc(f.plan) + (f.destacado ? ' <em>El más elegido</em>' : '') + (f.aplicaMinimo ? '<small>Se aplica el mínimo por comunidad</small>' : '') + '</th><td><b>' + esc(f.totalTexto) + '</b><small>' + esc(iva) + '</small></td></tr>';
          }).join('') + '</tbody>';
        b.appendChild(t);
        b.appendChild(el('p', 'hdc-nota', esc(m.nota)));
        b.appendChild(filaBotones(m.acciones));
        break;
      case 'servicios':
        b = el('div', 'hdc-tarjeta hdc-servicios');
        b.innerHTML = '<ul>' + m.servicios.map(function (s) { return '<li><b>' + esc(s.nombre) + '</b><span>' + esc(s.descripcion) + '</span></li>'; }).join('') + '</ul>';
        break;
      case 'acciones':
        b = el('div', 'hdc-tarjeta hdc-bloque' + (m.estilo === 'urgente' ? ' hdc-urgente' : ''));
        if (m.titulo) b.appendChild(el('p', 'hdc-bloque-tit', esc(m.titulo)));
        b.appendChild(filaBotones(m.acciones));
        if (m.nota) b.appendChild(el('p', 'hdc-nota', esc(m.nota)));
        break;
      case 'resumen':
        b = el('div', 'hdc-tarjeta hdc-resumen' + (m.urgente ? ' hdc-urgente' : ''));
        b.appendChild(el('p', 'hdc-bloque-tit', esc(m.titulo)));
        var dl = el('dl'); m.campos.forEach(function (kv) { dl.appendChild(el('dt', '', esc(kv[0]))); dl.appendChild(el('dd', '', esc(kv[1]))); });
        b.appendChild(dl);
        b.appendChild(filaBotones(m.acciones));
        if (m.privacidad) b.appendChild(el('p', 'hdc-nota', 'Al pulsar «Enviar» aceptas la <a href="' + esc(E.resolverEnlace('privacidad', CTX)) + '" target="_blank" rel="noopener">política de privacidad</a>: usamos tus datos solo para responder a tu solicitud.'));
        break;
      default: return;
    }
    fila.appendChild(b);
    log.appendChild(fila);
  }
  function bajar() { log.scrollTop = log.scrollHeight; }

  function pintarChips(chips) {
    chipsBox.innerHTML = '';
    (chips || []).forEach(function (c) {
      var n;
      if (c.enlace) { n = el('a', 'hdc-chip'); n.href = E.resolverEnlace(c.enlace, CTX); }
      else { n = el('button', 'hdc-chip'); n.type = 'button'; n.addEventListener('click', function () { pulsar(c); }); }
      n.textContent = c.etiqueta;
      chipsBox.appendChild(n);
    });
    chipsBox.hidden = !chipsBox.children.length;
  }

  /* ---------- conversación ---------- */
  var cola = Promise.resolve(), ocupado = false;
  function escribiendo(on) {
    var t = log.querySelector('.hdc-escribiendo');
    if (on && !t) { t = el('div', 'hdc-fila hdc-bot hdc-escribiendo', '<div class="hdc-burbuja" aria-label="El asistente está escribiendo"><i></i><i></i><i></i></div>'); log.appendChild(t); bajar(); }
    if (!on && t) t.remove();
  }
  var reducir = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function esperar(ms) { return new Promise(function (r) { setTimeout(r, reducir ? 0 : ms); }); }
  function historialTexto() {
    return mem.hist.filter(function (h) { return h.m && h.m.tipo === 'texto'; }).slice(-8).map(function (h) { return { de: h.de, texto: h.m.texto }; });
  }

  /** Respuesta del motor; para texto libre consulta antes al LLM (si está disponible). */
  function obtenerRespuesta(entrada) {
    var texto = typeof entrada === 'string' ? entrada : null;
    if (texto && llmDisponible && E.debeUsarLLM(mem.estado, texto)) {
      escribiendo(true);
      return E.llamarLLM(LLM_URL, E.payloadLLM(mem.estado, historialTexto().slice(0, -1), texto)).then(function (llm) {
        return E.responder(mem.estado, llm ? { texto: texto, llm: llm } : texto);
      });
    }
    return Promise.resolve(E.responder(mem.estado, entrada));
  }

  function enviar(entrada, etiquetaUsuario) {
    if (etiquetaUsuario) { var it = { de: 'yo', m: { tipo: 'texto', texto: etiquetaUsuario } }; mem.hist.push(it); pintar(it); bajar(); }
    pintarChips([]);
    cola = cola.then(function () {
      return obtenerRespuesta(entrada).then(function (r) {
        mem.estado = r.estado; mem.chips = r.chips;
        r.mensajes.forEach(function (m) { mem.hist.push({ de: 'bot', m: m, fuente: r.fuente }); });
        guardar();
        var p = Promise.resolve();
        r.mensajes.forEach(function (m, i) {
          p = p.then(function () { escribiendo(true); return esperar(i === 0 ? 380 : 240); }).then(function () { escribiendo(false); pintar({ de: 'bot', m: m, fuente: r.fuente }); bajar(); });
        });
        return p.then(function () {
          escribiendo(false); pintarChips(r.chips); bajar();
          // Texto escrito en el resumen pidiendo enviar («enviar», «envíalo»…): se envía igual que con el botón.
          if (r.enviarSolicitud) enviarSolicitud(null, true);
        });
      });
    }).catch(function () { escribiendo(false); });
    return cola;
  }

  function pulsar(a) {
    if (a.accion === 'enviar') return enviarSolicitud(a.etiqueta);
    if (a.accion === 'reset') return reiniciar();
    var entrada = a.accion ? { accion: a.accion, valor: a.valor, texto: a.texto || a.etiqueta } : (a.texto || a.etiqueta);
    enviar(entrada, a.etiqueta);
  }

  function datosCompletos(f) {
    var d = f && f.datos;
    if (!d || !d.nombre || !(d.telefono || d.email)) return false;
    if (f.tipo === 'urgencia') return !!d.telefono;
    return true;
  }
  function enviarSolicitud(etiqueta, yaEscrito) {
    if (ocupado) return;
    var f = mem.estado.flujo;
    if (!f && !yaEscrito) f = mem.estado.ultimaSolicitud;
    if (!f || !f.datos) return;
    if (!datosCompletos(f)) return; // nunca se envía una solicitud a la que le falten datos
    ocupado = true;
    if (!yaEscrito) { var it = { de: 'yo', m: { tipo: 'texto', texto: etiqueta || 'Enviar solicitud' } }; mem.hist.push(it); pintar(it); bajar(); }
    var calc = (f.conCalc || f.datos.servicio === 'Plan de mantenimiento') && f.datos.viviendas ? { viviendas: f.datos.viviendas, garajes: f.datos.garajes || 0 } : null;
    var datos = E.payloadFormSubmit(f.datos, calc, f.tipo);
    escribiendo(true);
    var ctl = window.AbortController ? new AbortController() : null, tmo = setTimeout(function () { if (ctl) ctl.abort(); }, 20000);
    fetch(E.ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, body: JSON.stringify(datos), signal: ctl ? ctl.signal : undefined })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return r.ok && String(j.success) !== 'false'; }); })
      .catch(function () { return false; })
      .then(function (ok) { clearTimeout(tmo); escribiendo(false); ocupado = false; enviar({ accion: ok ? 'envio_ok' : 'envio_error' }); });
  }

  function reiniciar() {
    mem = { estado: E.crearEstado(), hist: [], abierto: true, chips: [] };
    try { sessionStorage.removeItem(CLAVE_NOMBRE); } catch (err) { /* nada */ }
    log.innerHTML = ''; guardar();
    enviar({ accion: 'inicio' });
  }

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var v = input.value.trim(); if (!v) return;
    input.value = '';
    enviar(v, v);
  });

  /* ---------- abrir / cerrar ---------- */
  var tactil = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  function abrir(si) {
    mem.abierto = si; guardar();
    panel.hidden = !si;
    raiz.classList.toggle('hdc-abierto', si);
    document.documentElement.classList.toggle('hdc-bloqueo', si);
    lanzador.setAttribute('aria-expanded', String(si));
    lanzador.setAttribute('aria-label', si ? 'Cerrar el asistente de HD Mantenimiento' : 'Abrir el asistente de HD Mantenimiento');
    if (si) {
      if (!mem.hist.length) enviar({ accion: 'inicio' });
      bajar();
      if (!tactil) setTimeout(function () { input.focus(); }, 30); else log.focus({ preventScroll: true });
    } else { lanzador.focus({ preventScroll: true }); }
  }
  lanzador.addEventListener('click', function () { abrir(panel.hidden); });
  raiz.querySelector('.hdc-cerrar').addEventListener('click', function () { abrir(false); });
  raiz.querySelector('.hdc-reset').addEventListener('click', reiniciar);
  document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && !panel.hidden) { ev.preventDefault(); abrir(false); } });

  mem.hist.forEach(pintar);
  pintarChips(mem.chips && mem.chips.length ? mem.chips : (mem.estado.chips || []));
  if (mem.abierto) abrir(true);

  window.HDChat = { abrir: function () { abrir(true); }, cerrar: function () { abrir(false); }, reiniciar: reiniciar, enviar: function (t) { abrir(true); return enviar(t, t); }, llm: function () { return { endpoint: LLM_URL, activo: llmDisponible }; } };
})();
