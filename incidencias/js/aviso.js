(function () {
  var E = HDINC.esc, q = new URLSearchParams(location.search);
  document.addEventListener('DOMContentLoaded', function () {
    var db = HDINC.cargar(), cid = q.get('c'), com = HDINC.comunidad(db, cid);
    var selCom = document.getElementById('a-com'), selPortal = document.getElementById('a-portal'), selTipo = document.getElementById('a-tipo');
    var foto = null;

    // Sin parámetro de QR: dejamos elegir comunidad (solo para probar la demo)
    if (!com) {
      document.getElementById('campo-com').hidden = false;
      db.comunidades.forEach(function (c) { selCom.insertAdjacentHTML('beforeend', '<option value="' + c.id + '">' + E(c.nombre) + ' · Ejemplo</option>'); });
      com = db.comunidades[0];
    }
    function pintarCom() {
      document.getElementById('com-nombre').textContent = com.nombre;
      document.getElementById('com-dir').textContent = com.direccion + ' · Ejemplo';
      selPortal.innerHTML = com.portales.map(function (p) { return '<option>' + E(p) + '</option>'; }).join('') + '<option>Otra zona común</option>';
      var p = q.get('p'); if (p && com.portales.indexOf(p) >= 0) selPortal.value = p;
    }
    selCom.value = com.id; pintarCom();
    selCom.addEventListener('change', function () { com = HDINC.comunidad(db, selCom.value); pintarCom(); });
    selTipo.innerHTML = '<option value="">Elige el tipo…</option>' + HDINC.TIPOS.map(function (t) { return '<option>' + E(t) + '</option>'; }).join('');

    // foto
    var inp = document.getElementById('a-foto'), prev = document.getElementById('foto-prev'), btn = document.getElementById('foto-btn');
    inp.addEventListener('change', function () {
      var f = inp.files && inp.files[0]; if (!f) return;
      HDINC.reducirImagen(f, 900).then(function (d) { foto = d; prev.querySelector('img').src = d; prev.style.display = 'block'; btn.style.display = 'none'; });
    });
    document.getElementById('foto-quitar').addEventListener('click', function () { foto = null; inp.value = ''; prev.style.display = 'none'; btn.style.display = 'flex'; });

    document.getElementById('form-aviso').addEventListener('submit', function (e) {
      e.preventDefault();
      var desc = document.getElementById('a-desc'), mal = desc.value.trim().length < 10;
      desc.closest('.campo').classList.toggle('error', mal);
      var tipoMal = !selTipo.value; selTipo.style.borderColor = tipoMal ? 'var(--peligro)' : ''; if (mal || tipoMal) return;
      var i = HDINC.crear({ comunidadId: com.id, portal: selPortal.value, tipo: selTipo.value, descripcion: desc.value.trim(), urgente: document.getElementById('a-urg').checked, contacto: document.getElementById('a-contacto').value.trim(), fotoAviso: foto });
      document.getElementById('vista-form').hidden = true;
      document.getElementById('vista-ok').hidden = false;
      document.getElementById('codigo').textContent = i.codigo;
      document.getElementById('ver-seg').href = 'seguimiento.html?codigo=' + encodeURIComponent(i.codigo);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    document.getElementById('copiar').addEventListener('click', function () {
      var t = document.getElementById('codigo').textContent, b = this;
      (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).catch(function () {}).then(function () { b.lastChild.textContent = 'Copiado'; });
    });
  });
})();
