/* Cabecera y banner comunes de la demo */
(function () {
  document.addEventListener('DOMContentLoaded', function () {
    var act = document.body.getAttribute('data-pagina') || '';
    function a(href, id, txt) { return '<a href="' + href + '"' + (act === id ? ' class="act"' : '') + '>' + txt + '</a>'; }
    var h = '<div class="banda-demo"><b>DEMO</b> · Maqueta clicable con datos de <b>ejemplo</b>. Se guarda solo en tu navegador; no se envía nada.</div>' +
      '<header class="cab-inc"><div class="contenedor cab-inc-fila">' +
      '<a class="logo" href="index.html"><img src="../img/pala.svg" alt="" width="30" height="44" style="height:40px;width:auto"><span class="logo-texto"><b><span data-empresa>HD</span> Incidencias</b><small>Demo</small></span></a>' +
      '<nav class="nav-inc">' + a('index.html', 'inicio', 'Cómo funciona') + a('aviso.html?c=ejemplo-a&p=Portal%201', 'aviso', 'Aviso del vecino') + a('panel.html', 'panel', 'Panel del administrador') + a('cartel.html', 'cartel', 'Cartel QR') +
      '<a class="volver" href="../index.html">← Web</a></nav></div></header>';
    document.body.insertAdjacentHTML('afterbegin', h);
    var f = document.createElement('script'); // los data-empresa de la cabecera inyectada
    if (window.HD) { document.querySelectorAll('[data-empresa]').forEach(function (el) { el.textContent = HD.config.NOMBRE_EMPRESA; }); }
    var t = document.documentElement.getAttribute('data-titulo'); if (t && window.HD) document.title = t.replace('{EMPRESA}', HD.config.NOMBRE_EMPRESA);
  });
})();
