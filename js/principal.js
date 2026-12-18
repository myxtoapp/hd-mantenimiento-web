/* Home: QR de ejemplo del hero, vídeo del hero y formulario de contacto (envío real con FormSubmit) */
(function () {
  var ENVIO = 'https://formsubmit.co/ajax/info@hdmantenimiento.com';
  var MOTIVO_PLAN = 'Quiero un plan de mantenimiento';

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
      function poster() { v.setAttribute('poster', cuadrado.matches ? 'media/poster-720x720.webp' : 'media/poster-1280x720.webp'); }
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

    // botones de los planes: bajan al formulario y preseleccionan el motivo
    var motivo = document.getElementById('f-motivo'), plan = document.getElementById('f-plan'), hint = document.getElementById('plan-elegido');
    function mostrarPlan() {
      if (!hint) return;
      if (plan && plan.value && motivo && motivo.value === MOTIVO_PLAN) { hint.textContent = 'Plan elegido: ' + plan.value; hint.hidden = false; }
      else { hint.hidden = true; if (plan && motivo && motivo.value !== MOTIVO_PLAN) plan.value = ''; }
    }
    document.querySelectorAll('[data-motivo]').forEach(function (a) {
      a.addEventListener('click', function () {
        if (motivo) motivo.value = a.getAttribute('data-motivo');
        if (plan) plan.value = a.getAttribute('data-plan') || '';
        mostrarPlan();
      });
    });
    if (motivo) motivo.addEventListener('change', mostrarPlan);

    // formulario
    var f = document.getElementById('form-presupuesto'); if (!f) return;
    var out = document.getElementById('exito'), errEnvio = document.getElementById('error-envio');
    function marcar(el, mal) { var c = el.closest('.campo'); if (c) c.classList.toggle('error', mal); }
    function dato(id) { var el = document.getElementById(id); return el ? el.value.trim() : ''; }

    f.addEventListener('submit', function (e) {
      e.preventDefault();
      out.classList.remove('visible'); errEnvio.classList.remove('visible');
      var ok = true;
      ['f-nombre', 'f-rol', 'f-tel', 'f-motivo', 'f-msg'].forEach(function (id) { var el = document.getElementById(id); var mal = !el.value.trim(); marcar(el, mal); if (mal) ok = false; });
      var em = document.getElementById('f-email'); var malE = em.value && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em.value); marcar(em, malE); if (malE) ok = false;
      var viv = document.getElementById('f-viv'); var malV = viv.value !== '' && !(parseInt(viv.value, 10) >= 1); marcar(viv, malV); if (malV) ok = false;
      var chk = document.getElementById('f-ok'); var err = document.getElementById('err-ok'); err.style.display = chk.checked ? 'none' : 'block'; if (!chk.checked) ok = false;
      if (!ok) { var p = f.querySelector('.error input,.error select,.error textarea'); if (p) p.focus(); else if (!chk.checked) chk.focus(); return; }

      // trampa para robots: si el campo oculto viene relleno, no se envía nada
      if (f.elements['_honey'] && f.elements['_honey'].value) { out.classList.add('visible'); return; }

      var datos = {
        'Nombre': dato('f-nombre'), 'Eres': dato('f-rol'), 'Teléfono': dato('f-tel'), 'Correo': dato('f-email'),
        'Motivo': dato('f-motivo'), 'Plan de interés': dato('f-plan'), 'Comunidad / dirección': dato('f-com'), 'Municipio': dato('f-mun'),
        'Número de viviendas': dato('f-viv'), 'Oficio': dato('f-tipo'), 'Mensaje': dato('f-msg'),
        '_subject': 'Nuevo mensaje desde hdmantenimiento.com', '_template': 'table', '_captcha': 'false', '_honey': ''
      };
      if (datos['Correo']) datos['_replyto'] = datos['Correo'];
      Object.keys(datos).forEach(function (k) { if (datos[k] === '') delete datos[k]; });
      datos['_honey'] = '';

      var btn = f.querySelector('button[type="submit"]'), txt = btn.innerHTML;
      btn.disabled = true; btn.textContent = 'Enviando…';
      var ctl = window.AbortController ? new AbortController() : null, tmo = setTimeout(function () { if (ctl) ctl.abort(); }, 20000);
      fetch(ENVIO, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(datos),
        signal: ctl ? ctl.signal : undefined
      }).then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, j: j }; });
      }).then(function (res) {
        if (res.ok && String(res.j.success) !== 'false') {
          f.reset(); if (plan) plan.value = ''; mostrarPlan();
          out.classList.add('visible'); out.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        } else { throw new Error('envio'); }
      }).catch(function () {
        errEnvio.classList.add('visible');
      }).then(function () {
        clearTimeout(tmo); btn.disabled = false; btn.innerHTML = txt;
      });
    });
  });
})();
