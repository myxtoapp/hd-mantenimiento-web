/* Rellena los datos de config.js en toda la web, gestiona el menú, el aviso de cookies y el pie legal. */
(function () {
  var C = window.HD_CONFIG || {};
  var script = document.currentScript;
  // ruta base de la web (funciona igual desde / y desde /incidencias/, con comun.js o comun.min.js)
  var BASE = script && script.src ? script.src.replace(/js\/comun(?:\.min)?\.js(\?.*)?$/, '') : '';

  function digits(v) { return String(v || '').replace(/[^\d]/g, ''); }
  function hasVal(v) { return typeof v === 'string' ? v.trim() !== '' : !!v; }

  function hrefFor(kind) {
    if (kind === 'tel' && hasVal(C.TELEFONO)) return 'tel:+' + (digits(C.TELEFONO).length === 9 ? '34' : '') + digits(C.TELEFONO);
    if (kind === 'wa' && hasVal(C.WHATSAPP)) return 'https://wa.me/' + digits(C.WHATSAPP);
    if (kind === 'mail' && hasVal(C.EMAIL)) return 'mailto:' + C.EMAIL;
    return null;
  }

  function aplicar() {
    // textos
    document.querySelectorAll('[data-cfg]').forEach(function (el) {
      var k = el.getAttribute('data-cfg'), v = C[k];
      if (v === undefined || v === '') return;
      if (k === 'WHATSAPP' && C.WHATSAPP_VISIBLE) v = C.WHATSAPP_VISIBLE;
      el.textContent = v;
    });
    // enlaces
    document.querySelectorAll('[data-cfg-href]').forEach(function (a) {
      var h = hrefFor(a.getAttribute('data-cfg-href'));
      if (h) { a.setAttribute('href', h); if (a.getAttribute('data-cfg-href') === 'wa') a.setAttribute('target', '_blank'), a.setAttribute('rel', 'noopener'); }
      else { a.setAttribute('href', a.getAttribute('data-fallback') || '#presupuesto'); }
    });
    // instagram opcional
    document.querySelectorAll('[data-cfg-instagram]').forEach(function (a) {
      if (C.INSTAGRAM) { a.setAttribute('href', C.INSTAGRAM); a.hidden = false; } else a.hidden = true;
    });
    // municipios (conserva enlaces SEO si ya existen en el HTML, o los genera desde MUNICIPIOS_URLS)
    var urls = C.MUNICIPIOS_URLS || {};
    document.querySelectorAll('[data-cfg-municipios]').forEach(function (ul) {
      if (ul.children.length > 0) return;
      ul.innerHTML = '';
      (C.MUNICIPIOS || []).forEach(function (m) {
        var li = document.createElement('li');
        if (urls[m]) {
          var a = document.createElement('a');
          a.href = BASE + urls[m];
          a.textContent = m;
          li.appendChild(a);
        } else {
          li.textContent = m;
        }
        ul.appendChild(li);
      });
    });
    // título (solo si la página declara data-titulo explícitamente)
    var t = document.documentElement.getAttribute('data-titulo');
    if (t) document.title = t.replace('{EMPRESA}', C.NOMBRE_EMPRESA).replace('{ZONA}', C.ZONA);
    document.querySelectorAll('[data-empresa]').forEach(function (el) { el.textContent = C.NOMBRE_EMPRESA; });
  }

  function menu() {
    var b = document.querySelector('.menu-btn'), n = document.querySelector('.nav');
    if (!b || !n) return;
    b.addEventListener('click', function () {
      var open = n.classList.toggle('abierto');
      b.setAttribute('aria-expanded', open ? 'true' : 'false');
      b.querySelector('use').setAttribute('href', open ? '#i-x' : '#i-menu');
    });
    n.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') { n.classList.remove('abierto'); b.setAttribute('aria-expanded', 'false'); b.querySelector('use').setAttribute('href', '#i-menu'); }
    });
    var h = document.querySelector('.cabecera');
    function sombra() { h.classList.toggle('con-sombra', window.scrollY > 6); }
    window.addEventListener('scroll', sombra, { passive: true }); sombra();
  }

  // Pie legal mínimo en las páginas que no tienen pie completo (demo)
  function pieLegal() {
    if (document.querySelector('.pie')) return;
    var f = document.createElement('footer');
    f.className = 'pie-min';
    f.innerHTML = '<div class="contenedor"><span>© ' + new Date().getFullYear() + ' HD Mantenimiento · ' + (C.DIRECCION || '') + ' · <a href="' + (hrefFor('tel') || '#') + '">' + (C.TELEFONO || '') + '</a></span>' +
      '<nav aria-label="Legal"><a href="' + BASE + 'index.html">Inicio</a><a href="' + BASE + 'aviso-legal.html">Aviso legal</a><a href="' + BASE + 'privacidad.html">Política de privacidad</a><a href="' + BASE + 'cookies.html">Cookies</a></nav></div>';
    document.body.appendChild(f);
  }

  // Aviso de cookies: guarda la elección en localStorage (clave hd_cookies)
  var CLAVE = 'hd_cookies';
  function leer() { try { return localStorage.getItem(CLAVE); } catch (e) { return null; } }
  function guardar(v) { try { localStorage.setItem(CLAVE, v); } catch (e) { /* sin almacenamiento: se vuelve a preguntar */ } }
  function mostrarCookies() {
    if (document.querySelector('.cookies-banner')) return;
    var d = document.createElement('div');
    d.className = 'cookies-banner';
    d.setAttribute('role', 'dialog');
    d.setAttribute('aria-label', 'Aviso de cookies');
    d.innerHTML = '<div class="cookies-txt"><b>Cookies</b><p>Esta web solo usa almacenamiento técnico necesario para funcionar. No usamos cookies publicitarias ni de seguimiento de terceros. <a href="' + BASE + 'cookies.html">Más información</a></p></div>' +
      '<div class="cookies-btns"><button type="button" class="btn btn-borde-azul btn-sm" data-cookies="necesarias">Solo necesarias</button><button type="button" class="btn btn-prim btn-sm" data-cookies="aceptadas">Aceptar</button></div>';
    d.addEventListener('click', function (e) {
      var v = e.target.closest && e.target.closest('[data-cookies]');
      if (!v) return;
      guardar(v.getAttribute('data-cookies'));
      d.parentNode && d.parentNode.removeChild(d);
    });
    document.body.appendChild(d);
  }
  function cookies() {
    if (!leer()) mostrarCookies();
    var r = document.getElementById('cookies-reset');
    if (r) r.addEventListener('click', function () { try { localStorage.removeItem(CLAVE); } catch (e) { /* nada */ } mostrarCookies(); });
  }

  window.HD = { config: C, hasVal: hasVal, hrefFor: hrefFor };
  document.addEventListener('DOMContentLoaded', function () { aplicar(); menu(); pieLegal(); cookies(); });
})();
