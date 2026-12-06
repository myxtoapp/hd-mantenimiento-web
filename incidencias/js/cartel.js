(function () {
  document.addEventListener('DOMContentLoaded', function () {
    var db = HDINC.cargar(), E = HDINC.esc, sc = document.getElementById('c-com'), sp = document.getElementById('c-portal');
    var q = new URLSearchParams(location.search);
    sc.innerHTML = db.comunidades.map(function (c) { return '<option value="' + c.id + '">' + E(c.nombre) + ' (Ejemplo)</option>'; }).join('');
    if (q.get('c')) sc.value = q.get('c');
    function portales() { var c = HDINC.comunidad(db, sc.value); sp.innerHTML = c.portales.map(function (p) { return '<option>' + E(p) + '</option>'; }).join(''); if (q.get('p')) sp.value = q.get('p'); }
    function pintar() {
      var c = HDINC.comunidad(db, sc.value), url = HDINC.baseSitio() + 'aviso.html?c=' + encodeURIComponent(c.id) + '&p=' + encodeURIComponent(sp.value);
      document.getElementById('qr').innerHTML = HDQR.svg(url, { color: '#12263F', margen: 0 });
      document.getElementById('p-com').textContent = c.nombre; document.getElementById('p-portal').textContent = sp.value + ' · ' + c.direccion;
      document.getElementById('url-qr').textContent = url;
    }
    portales(); pintar();
    sc.addEventListener('change', function () { q.delete('p'); portales(); pintar(); }); sp.addEventListener('change', pintar);
    document.getElementById('imprimir').addEventListener('click', function () { window.print(); });
  });
})();
