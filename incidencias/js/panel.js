(function () {
  var E = HDINC.esc, S = HDINC.ESTADOS;
  var filtroCom = 'todas', filtroEst = 'todos', texto = '', abierta = null;
  var db;
  function $(id) { return document.getElementById(id); }

  function lista() {
    return db.incidencias.filter(function (i) {
      if (filtroCom !== 'todas' && i.comunidadId !== filtroCom) return false;
      if (filtroEst !== 'todos' && i.estado !== filtroEst) return false;
      if (texto) { var t = (i.codigo + ' ' + (i.titulo || '') + ' ' + i.descripcion + ' ' + i.tipo + ' ' + i.portal).toLowerCase(); if (t.indexOf(texto) < 0) return false; }
      return true;
    });
  }
  function resumenCom() {
    var h = '<button class="com-card' + (filtroCom === 'todas' ? ' on' : '') + '" data-com="todas"><b>Todas las comunidades</b><small>' + db.incidencias.filter(function (i) { return i.estado !== 'cerrada'; }).length + ' abiertas · ' + db.incidencias.length + ' en total</small></button>';
    db.comunidades.forEach(function (c) {
      var t = db.incidencias.filter(function (i) { return i.comunidadId === c.id; }), ab = t.filter(function (i) { return i.estado !== 'cerrada'; }).length;
      h += '<button class="com-card' + (filtroCom === c.id ? ' on' : '') + '" data-com="' + c.id + '"><b>' + E(c.nombre) + ' <span class="badge eje">Ejemplo</span></b><small>' + ab + ' abiertas · ' + t.length + ' en total</small></button>';
    });
    $('resumen-com').innerHTML = h;
    $('resumen-com').querySelectorAll('[data-com]').forEach(function (b) { b.addEventListener('click', function () { filtroCom = b.getAttribute('data-com'); pintar(); }); });
  }
  function chips() {
    var base = db.incidencias.filter(function (i) { return filtroCom === 'todas' || i.comunidadId === filtroCom; });
    var h = '<button class="chip' + (filtroEst === 'todos' ? ' on' : '') + '" data-est="todos">Todos<em>' + base.length + '</em></button>';
    S.forEach(function (s) { h += '<button class="chip' + (filtroEst === s.id ? ' on' : '') + '" data-est="' + s.id + '">' + s.nombre + '<em>' + base.filter(function (i) { return i.estado === s.id; }).length + '</em></button>'; });
    $('chips').innerHTML = h;
    $('chips').querySelectorAll('[data-est]').forEach(function (b) { b.addEventListener('click', function () { filtroEst = b.getAttribute('data-est'); pintar(); }); });
  }
  function faltas(i) {
    if (i.estado === 'cerrada') return '';
    var h = '';
    h += i.fotoTrabajo ? '<span class="badge ok">Foto ✓</span>' : '<span class="badge mal">Sin foto del trabajo</span>';
    h += i.factura ? '<span class="badge ok">Factura ✓</span>' : '<span class="badge mal">Sin factura</span>';
    return '<div class="falta">' + h + '</div>';
  }
  /* Extras solo para los avisos de ejemplo que traen título, origen, foto destacada o factura con enlace */
  function origenBadge(i) {
    if (i.origen === 'vecino') return '<span class="badge origen vecino">Subido por vecino</span>';
    if (i.origen === 'administrador') return '<span class="badge origen admin">Creado por el administrador</span>';
    return '';
  }
  function pendienteBadge(i) {
    return (i.origen === 'vecino' && i.estado === 'recibida') ? '<span class="badge mal">Pendiente de revisión</span>' : '';
  }
  function enlaceFactura(i, clase) {
    if (!i.factura || !i.factura.url) return '';
    return '<a class="' + clase + '" href="' + E(i.factura.url) + '" target="_blank" rel="noopener" aria-label="Ver la factura de ejemplo ' + E(i.factura.numero || '') + ' en PDF (se abre en una pestaña nueva)"><svg class="ico"><use href="#i-file"/></svg>Ver factura PDF' + (i.factura.numero ? ' · ' + E(i.factura.numero) : '') + '</a>';
  }
  function tarjetaExtra(i, c) {
    var foto = '';
    if (i.estado === 'cerrada' && i.fotoTrabajo) foto = '<img class="tarj-foto" src="' + E(i.fotoTrabajo) + '" alt="Foto del trabajo realizado: ' + E(i.titulo || i.tipo) + '">';
    else if (i.fotoAviso) foto = '<img class="tarj-foto" src="' + E(i.fotoAviso) + '" alt="Foto enviada por el vecino: ' + E(i.titulo || i.tipo) + '">';
    var enlace = enlaceFactura(i, 'tarj-factura');
    return '<div class="tarj-caja' + (enlace ? ' con-factura' : '') + '">' +
      '<button class="tarj-inc' + (i.urgente ? ' urgente' : '') + (i.estado === 'cerrada' ? ' cerrada' : '') + '" data-cod="' + E(i.codigo) + '">' +
      '<span class="cod">' + E(i.codigo) + (i.ejemplo ? ' · Ejemplo' : ' · Demo') + '</span>' +
      '<span class="origenes">' + origenBadge(i) + pendienteBadge(i) + '</span>' +
      '<b class="tit">' + E(i.titulo || i.tipo) + (i.urgente ? ' <span class="badge urg">Urgente</span>' : '') + '</b>' +
      '<span class="tipo-inc">' + E(i.tipo) + '</span>' +
      foto +
      '<span class="meta">' + E(c ? c.nombre : '') + ' · ' + E(i.portal) + '<br>' + HDINC.relativa(i.creada) + '</span>' + faltas(i) + '</button>' +
      enlace + '</div>';
  }
  function tablero() {
    var l = lista(), h = '';
    S.forEach(function (s) {
      if (filtroEst !== 'todos' && filtroEst !== s.id) return;
      var items = l.filter(function (i) { return i.estado === s.id; });
      h += '<section class="col' + (items.length ? '' : ' vacia') + '"><h3>' + s.nombre + '<span>' + items.length + '</span></h3>';
      items.forEach(function (i) {
        var c = HDINC.comunidad(db, i.comunidadId);
        if (i.titulo || i.origen) { h += tarjetaExtra(i, c); return; }
        h += '<button class="tarj-inc' + (i.urgente ? ' urgente' : '') + (i.estado === 'cerrada' ? ' cerrada' : '') + '" data-cod="' + i.codigo + '"><span class="cod">' + E(i.codigo) + (i.ejemplo ? ' · Ejemplo' : ' · Demo') + '</span><b>' + E(i.tipo) + (i.urgente ? ' <span class="badge urg">Urgente</span>' : '') + '</b><span class="meta">' + E(c ? c.nombre : '') + ' · ' + E(i.portal) + '<br>' + HDINC.relativa(i.creada) + '</span>' + faltas(i) + '</button>';
      });
      h += '</section>';
    });
    $('tablero').innerHTML = h;
    $('tablero').querySelectorAll('[data-cod]').forEach(function (b) { b.addEventListener('click', function () { abrir(b.getAttribute('data-cod')); }); });
  }
  function pintar() { db = HDINC.cargar(); resumenCom(); chips(); tablero(); if (abierta) detalle(abierta, true); }

  /* Detalle */
  function abrir(cod) { abierta = cod; detalle(cod); $('fondo').classList.add('abierto'); $('cajon').classList.add('abierto'); }
  function cerrarCajon() { abierta = null; $('fondo').classList.remove('abierto'); $('cajon').classList.remove('abierto'); }
  function msg(txt, tipo) { var m = $('c-msg'); if (!m) return; m.textContent = txt; m.className = 'mensaje visible ' + tipo; }
  function detalle(cod) {
    var i = HDINC.buscar(db, cod); if (!i) return cerrarCajon();
    var c = HDINC.comunidad(db, i.comunidadId), f = HDINC.faltaParaCerrar(i);
    var botones = S.map(function (s) {
      var actual = s.id === i.estado, bloq = s.id === 'cerrada' && f.length && !actual;
      return '<button data-ir="' + s.id + '" class="' + (actual ? 'actual' : '') + (bloq ? ' bloq' : '') + '"' + (actual ? ' disabled' : '') + '>' + (bloq ? '<svg class="ico"><use href="#i-lock"/></svg>' : '') + s.nombre + '</button>';
    }).join('');
    var hist = i.historial.slice().reverse().map(function (h) { return '<li><b>' + HDINC.estadoNombre(h.estado) + '</b> · ' + HDINC.fecha(h.fecha) + (h.nota ? '<br>' + E(h.nota) : '') + '</li>'; }).join('');
    $('cajon').innerHTML =
      '<div class="cajon-cab"><div><span class="cod" style="font-weight:800;color:var(--suave);font-size:.8rem">' + E(i.codigo) + (i.ejemplo ? ' · <span class="badge eje">Ejemplo</span>' : ' · <span class="badge eje">Demo</span>') + '</span><h2>' + E(i.titulo || i.tipo) + (i.urgente ? ' <span class="badge urg">Urgente</span>' : '') + '</h2>' + (i.titulo || i.origen ? '<div class="origenes">' + (i.titulo ? '<span class="tipo-inc">' + E(i.tipo) + '</span>' : '') + origenBadge(i) + pendienteBadge(i) + '</div>' : '') + '</div><button class="cerrar" id="x" aria-label="Cerrar"><svg class="ico"><use href="#i-x"/></svg></button></div>' +
      '<div class="datos-inc"><span><b>' + E(c ? c.nombre : '') + '</b> · ' + E(i.portal) + '</span><span>' + E(i.descripcion) + '</span><span>Recibida ' + HDINC.fecha(i.creada) + (i.contacto ? ' · Contacto: ' + E(i.contacto) : '') + '</span></div>' +
      (i.fotoAviso ? '<img class="img-inc" src="' + i.fotoAviso + '" alt="Foto del vecino">' : '') +
      (i.fotoTrabajo && i.factura && i.factura.url ? '<h4>Foto del trabajo realizado</h4><img class="img-inc" src="' + E(i.fotoTrabajo) + '" alt="Foto del trabajo realizado">' : '') +
      '<h4>Estado</h4><div class="btn-estados">' + botones + '</div>' +
      '<div class="campo" style="margin-top:12px"><label for="c-nota">Nota para el historial (opcional)</label><input id="c-nota" placeholder="Ej.: visita el jueves por la mañana"></div>' +
      '<h4>Para cerrar hacen falta dos cosas</h4><div class="req">' +
      '<div class="req-fila' + (i.fotoTrabajo ? ' ok' : '') + '"><span class="tic"><svg class="ico"><use href="#i-' + (i.fotoTrabajo ? 'check' : 'camera') + '"/></svg></span><div><b>Foto del trabajo terminado</b><small>' + (i.fotoTrabajo ? 'Adjuntada' : 'Sin adjuntar') + '</small></div><label class="btn btn-borde-azul btn-sm">' + (i.fotoTrabajo ? 'Cambiar' : 'Subir foto') + '<input type="file" id="f-foto" accept="image/*"></label></div>' +
      '<div class="req-fila' + (i.factura ? ' ok' : '') + '"><span class="tic"><svg class="ico"><use href="#i-' + (i.factura ? 'check' : 'file') + '"/></svg></span><div><b>Factura</b><small>' + (i.factura ? E(i.factura.nombre) : 'Sin adjuntar (PDF o imagen)') + '</small>' + (i.factura && i.factura.url ? enlaceFactura(i, 'tarj-factura en-detalle') : '') + '</div><label class="btn btn-borde-azul btn-sm">' + (i.factura ? 'Cambiar' : 'Subir factura') + '<input type="file" id="f-fact" accept="application/pdf,image/*"></label></div></div>' +
      '<div class="mensaje" id="c-msg"></div>' +
      (i.estado !== 'cerrada' ? '<button class="btn btn-azul" id="cerrar-inc" style="margin-top:14px;width:100%' + (f.length ? ';opacity:.55' : '') + '"' + (f.length ? ' aria-disabled="true"' : '') + '><svg class="ico"><use href="#i-' + (f.length ? 'lock' : 'check') + '"/></svg>Cerrar incidencia</button>' : '<div class="mensaje bien visible" style="margin-top:14px">Incidencia cerrada con foto y factura.</div>') +
      '<h4>Historial</h4><ul class="hist">' + hist + '</ul>' +
      '<p style="margin-top:20px;font-size:.82rem;color:var(--suave)"><a href="seguimiento.html?codigo=' + encodeURIComponent(i.codigo) + '" target="_blank">Ver lo que ve el vecino →</a></p>';

    $('x').addEventListener('click', cerrarCajon);
    function ir(est) {
      var r = HDINC.cambiarEstado(i.codigo, est, $('c-nota').value.trim());
      if (!r.ok) return msg(r.error + ' Súbelo y vuelve a intentarlo.', 'error');
      pintar(); msg('Estado cambiado a «' + HDINC.estadoNombre(est) + '».', 'bien');
    }
    $('cajon').querySelectorAll('[data-ir]').forEach(function (b) { b.addEventListener('click', function () { ir(b.getAttribute('data-ir')); }); });
    var cb = $('cerrar-inc'); if (cb) cb.addEventListener('click', function () { ir('cerrada'); });
    $('f-foto').addEventListener('change', function () {
      var file = this.files[0]; if (!file) return;
      HDINC.reducirImagen(file, 900).then(function (d) { HDINC.adjuntar(i.codigo, 'fotoTrabajo', d); pintar(); msg('Foto adjuntada.', 'bien'); }).catch(function () { msg('No se pudo leer la imagen.', 'error'); });
    });
    $('f-fact').addEventListener('change', function () {
      var file = this.files[0]; if (!file) return;
      // Demo: solo se guarda el nombre del archivo, no el contenido
      HDINC.adjuntar(i.codigo, 'factura', { nombre: file.name, fecha: new Date().toISOString() }); pintar(); msg('Factura adjuntada («' + file.name + '»). En la demo solo se guarda el nombre.', 'bien');
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    db = HDINC.cargar();
    var q = new URLSearchParams(location.search); if (q.get('c')) filtroCom = q.get('c');
    $('buscar').addEventListener('input', function () { texto = this.value.trim().toLowerCase(); tablero(); });
    $('fondo').addEventListener('click', cerrarCajon);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') cerrarCajon(); });
    pintar();
    if (q.get('abrir')) abrir(q.get('abrir'));
  });
})();
