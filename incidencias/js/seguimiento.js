(function () {
  var E = HDINC.esc;
  function mostrar(codigo) {
    var db = HDINC.cargar(), i = HDINC.buscar(db, codigo), out = document.getElementById('resultado');
    if (!codigo) { out.innerHTML = ''; return; }
    if (!i) { out.innerHTML = '<div class="mensaje error visible">No encontramos ese código. Revisa que esté bien escrito.</div>'; return; }
    var c = HDINC.comunidad(db, i.comunidadId), idx = HDINC.ESTADOS.map(function (e) { return e.id; }).indexOf(i.estado);
    var li = HDINC.ESTADOS.map(function (e, n) {
      var h = i.historial.filter(function (x) { return x.estado === e.id; }).pop();
      var cls = n < idx ? 'hecho' : (n === idx ? 'actual' : '');
      return '<li class="' + cls + '"><span class="pt">' + (n < idx || (n === idx && e.id === 'cerrada') ? '✓' : (n + 1)) + '</span><b>' + e.nombre + '</b><small>' + (h ? HDINC.fecha(h.fecha) + (h.nota ? ' · ' + E(h.nota) : '') : e.desc) + '</small></li>';
    }).join('');
    var cerrada = i.estado === 'cerrada';
    out.innerHTML = '<div class="panel-caja"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center"><b style="font-size:1.15rem;color:var(--azul)">' + E(i.codigo) + '</b><span class="estado-pill e-' + i.estado + '"><i></i>' + HDINC.estadoNombre(i.estado) + '</span></div>' +
      '<div class="datos-inc"><span><b>' + E(i.tipo) + '</b>' + (i.urgente ? ' <span class="badge urg">Urgente</span>' : '') + (i.ejemplo ? ' <span class="badge eje">Ejemplo</span>' : '') + '</span><span>' + E(c ? c.nombre : '') + ' · ' + E(i.portal) + '</span><span>' + E(i.descripcion) + '</span><span>Aviso recibido: ' + HDINC.fecha(i.creada) + '</span></div>' +
      (i.fotoAviso ? '<img class="img-inc" src="' + i.fotoAviso + '" alt="Foto del aviso">' : '') +
      '<ol class="linea-tiempo">' + li + '</ol>' +
      (cerrada ? '<div class="mensaje bien visible"><b>Resuelta.</b> El trabajo se cerró con foto del resultado y factura a nombre de la comunidad.' + (i.fotoTrabajo ? '<img class="img-inc" src="' + i.fotoTrabajo + '" alt="Foto del trabajo terminado">' : '') + '</div>' : '') + '</div>';
  }
  document.addEventListener('DOMContentLoaded', function () {
    var inp = document.getElementById('codigo'), c = new URLSearchParams(location.search).get('codigo');
    if (c) { inp.value = c; mostrar(c); }
    document.getElementById('form-buscar').addEventListener('submit', function (e) { e.preventDefault(); mostrar(inp.value); history.replaceState(null, '', '?codigo=' + encodeURIComponent(inp.value.trim())); });
  });
})();
