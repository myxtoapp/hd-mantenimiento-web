/* Mapa de cobertura: municipios de Málaga y alrededores (límites © colaboradores de OpenStreetMap, ODbL).
   Los datos están en js/mapa-datos.js (simplificados). Los municipios cubiertos salen de js/config.js (MUNICIPIOS). */
(function () {
  var svg = document.getElementById('mapa-zona'), D = window.HD_MAPA;
  if (!svg || !D) return;
  var NS = 'http://www.w3.org/2000/svg', tip = document.getElementById('mapa-tip'), caja = svg.parentNode;
  var cubiertos = (window.HD_CONFIG && window.HD_CONFIG.MUNICIPIOS) || (window.CONFIG && window.CONFIG.MUNICIPIOS) || null;
  svg.setAttribute('viewBox', '0 0 ' + D.ancho + ' ' + D.alto);
  function el(n, a, p) { var e = document.createElementNS(NS, n); for (var k in a) e.setAttribute(k, a[k]); (p || svg).appendChild(e); return e; }
  // mar y rejilla sutil
  el('rect', { width: D.ancho, height: D.alto, class: 'm-mar' });
  var rot = el('text', { x: D.ancho * 0.62, y: D.alto - 34, class: 'm-mar-txt' }); rot.textContent = 'Mar Mediterráneo';
  var ctx = el('g', { class: 'm-ctx' }), cub = el('g', { class: 'm-cub' }), lab = el('g', { class: 'm-lab', 'aria-hidden': 'true' });
  var paths = {};
  D.municipios.forEach(function (m) {
    var esCub = cubiertos ? cubiertos.indexOf(m.n) > -1 : m.c;
    var p = el('path', { d: m.d, 'fill-rule': 'evenodd', 'data-n': m.n, class: esCub ? 'm-p cub' : 'm-p' }, esCub ? cub : ctx);
    if (esCub) { p.setAttribute('tabindex', '0'); p.setAttribute('role', 'img'); p.setAttribute('aria-label', m.n + ' (zona de cobertura)'); paths[m.n] = { p: p, m: m }; }
    else if (m.n !== 'Macharaviaya' && m.n !== 'Moclinejo') { var t = el('text', { x: m.cx, y: m.cy, class: 'm-t-ctx' }, lab); t.textContent = m.n; }
  });
  // etiqueta fija de Málaga
  if (paths['Málaga']) { var mm = paths['Málaga'].m; var t = el('text', { x: mm.cx - 10, y: mm.cy + 40, class: 'm-t-main' }, lab); t.textContent = 'Málaga'; }
  // llevar el resaltado al frente
  function resaltar(n, on) {
    Object.keys(paths).forEach(function (k) { paths[k].p.classList.remove('on'); });
    document.querySelectorAll('#lista-mun li').forEach(function (li) { li.classList.toggle('on', on && li.textContent === n); });
    if (on && paths[n]) { paths[n].p.classList.add('on'); cub.appendChild(paths[n].p); }
  }
  function mostrar(n, ev) {
    resaltar(n, true); if (!tip) return;
    tip.textContent = n; tip.hidden = false;
    var r = caja.getBoundingClientRect(), x, y;
    if (ev && ev.clientX) { x = ev.clientX - r.left; y = ev.clientY - r.top; }
    else { var s = r.width / D.ancho, m = paths[n].m; x = m.cx * s; y = m.cy * s; }
    tip.style.left = Math.max(40, Math.min(r.width - 40, x)) + 'px'; tip.style.top = (y - 14) + 'px';
  }
  function ocultar() { resaltar(null, false); if (tip) tip.hidden = true; }
  Object.keys(paths).forEach(function (n) {
    var p = paths[n].p;
    p.addEventListener('mousemove', function (e) { mostrar(n, e); });
    p.addEventListener('mouseleave', ocultar);
    p.addEventListener('focus', function () { mostrar(n); });
    p.addEventListener('blur', ocultar);
    p.addEventListener('click', function (e) { mostrar(n, e); });
  });
  // lista (delegación: los <li> los crea comun.js desde la configuración)
  var ul = document.getElementById('lista-mun');
  function liDe(e) { return e.target.closest && e.target.closest('li'); }
  if (ul) {
    ul.addEventListener('mouseover', function (e) { var li = liDe(e); if (li) mostrar(li.textContent); });
    ul.addEventListener('mouseleave', ocultar);
    ul.addEventListener('focusin', function (e) { var li = liDe(e); if (li) mostrar(li.textContent); });
    ul.addEventListener('focusout', ocultar);
    var poner = function () { ul.querySelectorAll('li').forEach(function (li) { li.setAttribute('tabindex', '0'); }); };
    poner(); new MutationObserver(poner).observe(ul, { childList: true });
  }
  document.addEventListener('click', function (e) { if (!caja.contains(e.target)) ocultar(); });
})();
