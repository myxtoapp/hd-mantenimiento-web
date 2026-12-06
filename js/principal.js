/* Home: QR de ejemplo y formulario de presupuesto (solo front-end, no envía nada) */
(function () {
  document.addEventListener('DOMContentLoaded', function () {
    var anio = document.getElementById('anio'); if (anio) anio.textContent = new Date().getFullYear();

    // QR de ejemplo del hero (apunta al aviso de la demo)
    var q = document.getElementById('qr-hero');
    if (q && window.HDQR) {
      var base = (HD.hasVal(HD.config.URL_SITIO) ? HD.config.URL_SITIO.replace(/\/$/, '') : location.origin + location.pathname.replace(/\/[^\/]*$/, ''));
      q.insertAdjacentHTML('afterbegin', HDQR.svg(base + '/incidencias/aviso.html?c=ejemplo-a&p=Portal%201', { color: '#12263F', margen: 1 }));
    }

    // vídeo del hero: una sola reproducción y se queda en el último fotograma; respeta «reducir movimiento»
    var v = document.getElementById('hero-video');
    if (v) {
      var rep = document.getElementById('hero-repetir'), cuadrado = window.matchMedia('(max-width: 899px)');
      var reducir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      function poster() { v.setAttribute('poster', cuadrado.matches ? 'media/poster-720x720.jpg' : 'media/poster-1280x720.jpg'); }
      poster(); cuadrado.addEventListener && cuadrado.addEventListener('change', poster);
      if (reducir) { v.removeAttribute('autoplay'); v.preload = 'none'; v.pause(); }
      else {
        v.autoplay = true; v.loop = false;
        var go = v.play(); if (go && go.catch) go.catch(function () { /* si el navegador lo bloquea, se queda el póster */ });
        v.addEventListener('ended', function () { if (rep) rep.classList.add('ver'); });
      }
      if (rep) rep.addEventListener('click', function () { rep.classList.remove('ver'); v.currentTime = 0; v.play(); });
      if (reducir && rep) { rep.classList.add('ver'); rep.lastChild.textContent = 'Ver animación'; }
    }

    // formulario
    var f = document.getElementById('form-presupuesto'); if (!f) return;
    function marcar(el, mal) { var c = el.closest('.campo'); if (c) c.classList.toggle('error', mal); }
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var ok = true;
      ['f-nombre', 'f-rol', 'f-tel', 'f-msg'].forEach(function (id) { var el = document.getElementById(id); var mal = !el.value.trim(); marcar(el, mal); if (mal) ok = false; });
      var em = document.getElementById('f-email'); var malE = em.value && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em.value); marcar(em, malE); if (malE) ok = false;
      var chk = document.getElementById('f-ok'); var err = document.getElementById('err-ok'); err.style.display = chk.checked ? 'none' : 'block'; if (!chk.checked) ok = false;
      var out = document.getElementById('exito');
      if (!ok) { out.classList.remove('visible'); var p = f.querySelector('.error input,.error select,.error textarea'); if (p) p.focus(); return; }
      var d = new FormData(f), t = '';
      d.forEach(function (v, k) { if (v) t += k + ': ' + v + '\n'; });
      document.getElementById('exito-datos').textContent = t;
      out.classList.add('visible');
    });
  });
})();
