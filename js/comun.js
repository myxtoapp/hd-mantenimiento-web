/* Rellena los datos de config.js en toda la web, marca los pendientes y gestiona el menú. */
(function () {
  var C = window.HD_CONFIG || {};
  function pend(v) { return typeof v === 'string' && v.trim().charAt(0) === '['; }
  function digits(v) { return String(v || '').replace(/[^\d]/g, ''); }
  function hasVal(v) { return v && !pend(v); }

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
      if (pend(v)) el.classList.add('ph'); else el.classList.remove('ph');
    });
    // enlaces
    document.querySelectorAll('[data-cfg-href]').forEach(function (a) {
      var h = hrefFor(a.getAttribute('data-cfg-href'));
      if (h) { a.setAttribute('href', h); if (a.getAttribute('data-cfg-href') === 'wa') a.setAttribute('target', '_blank'), a.setAttribute('rel', 'noopener'); }
      else { a.setAttribute('href', a.getAttribute('data-fallback') || '#presupuesto'); a.setAttribute('title', 'Pendiente: rellenar en js/config.js'); }
    });
    // instagram opcional
    document.querySelectorAll('[data-cfg-instagram]').forEach(function (a) {
      if (C.INSTAGRAM) a.setAttribute('href', C.INSTAGRAM); else a.hidden = true;
    });
    // municipios
    document.querySelectorAll('[data-cfg-municipios]').forEach(function (ul) {
      ul.innerHTML = '';
      (C.MUNICIPIOS || []).forEach(function (m) {
        var li = document.createElement('li'); li.textContent = m; if (pend(m)) li.className = 'ph';
        ul.appendChild(li);
      });
    });
    // título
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

  window.HD = { config: C, pend: pend, hasVal: hasVal, hrefFor: hrefFor };
  document.addEventListener('DOMContentLoaded', function () { aplicar(); menu(); });
})();
