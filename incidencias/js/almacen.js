/* Almacén de la DEMO de incidencias. Todo en localStorage; datos de ejemplo. No hay servidor. */
(function (g) {
  var KEY = 'hd_incidencias_demo_v1';
  var ESTADOS = [
    { id: 'recibida', nombre: 'Recibida', desc: 'El aviso ha llegado' },
    { id: 'visita', nombre: 'Visita', desc: 'Se visita la finca' },
    { id: 'presupuesto', nombre: 'Presupuesto', desc: 'Presupuesto por escrito' },
    { id: 'en_curso', nombre: 'En curso', desc: 'Se está haciendo el trabajo' },
    { id: 'cerrada', nombre: 'Cerrada', desc: 'Con foto y factura' }
  ];
  var TIPOS = ['Fontanería / fuga', 'Atasco / bajante', 'Electricidad / iluminación', 'Cerrajería / puerta', 'Humedad / filtración', 'Albañilería / pintura', 'Cubierta / terraza', 'Otro'];
  var COMUNIDADES = [
    { id: 'ejemplo-a', nombre: 'Comunidad Ejemplo A', direccion: 'Calle Ejemplo, 1', portales: ['Portal 1', 'Portal 2', 'Garaje'] },
    { id: 'ejemplo-b', nombre: 'Residencial Ejemplo B', direccion: 'Avenida Ejemplo, 23', portales: ['Bloque A', 'Bloque B', 'Zona de piscina'] },
    { id: 'ejemplo-c', nombre: 'Edificio Ejemplo C', direccion: 'Plaza Ejemplo, 5', portales: ['Portal único'] }
  ];

  function ilustracion(titulo, c1, c2) {
    var s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 200"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + c1 + '"/><stop offset="1" stop-color="' + c2 + '"/></linearGradient></defs><rect width="320" height="200" fill="url(#g)"/><g fill="#fff" opacity=".55"><rect x="40" y="40" width="70" height="120" rx="4"/><rect x="130" y="70" width="90" height="90" rx="4"/><rect x="240" y="100" width="50" height="60" rx="4"/></g><rect x="20" y="160" width="280" height="6" fill="#12263F" opacity=".25"/><text x="160" y="28" font-family="sans-serif" font-size="15" font-weight="700" text-anchor="middle" fill="#12263F">' + titulo + '</text><text x="160" y="186" font-family="sans-serif" font-size="12" text-anchor="middle" fill="#12263F" opacity=".7">Imagen de ejemplo</text></svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
  }
  function hace(h) { return new Date(Date.now() - h * 3600e3).toISOString(); }

  function semilla() {
    var f1 = ilustracion('Foto del vecino', '#cfe0f0', '#9fb8d1'), f2 = ilustracion('Trabajo terminado', '#FBF1E3', '#EBCB9A');
    function inc(n, com, portal, tipo, desc, estado, h, extra) {
      var o = { codigo: 'INC-2026-' + ('000' + n).slice(-4), comunidadId: com, portal: portal, tipo: tipo, descripcion: desc, urgente: false, contacto: '', fotoAviso: f1, estado: estado, creada: hace(h), historial: [{ estado: 'recibida', fecha: hace(h), nota: 'Aviso recibido por QR.' }], fotoTrabajo: null, factura: null, ejemplo: true };
      var pasos = { visita: 1, presupuesto: 2, en_curso: 3, cerrada: 4 }, notas = { visita: 'Visita programada con el técnico.', presupuesto: 'Presupuesto enviado al administrador.', en_curso: 'Presupuesto aceptado. Trabajo en marcha.', cerrada: 'Trabajo terminado y facturado.' };
      var orden = ['visita', 'presupuesto', 'en_curso', 'cerrada'];
      for (var i = 0; i < pasos[estado] || 0; i++) o.historial.push({ estado: orden[i], fecha: hace(Math.max(h - (i + 1) * 5, 1)), nota: notas[orden[i]] });
      if (extra) Object.keys(extra).forEach(function (k) { o[k] = extra[k]; });
      return o;
    }
    return {
      version: 1, contador: 7,
      comunidades: COMUNIDADES,
      incidencias: [
        inc(1, 'ejemplo-a', 'Garaje', 'Fontanería / fuga', 'Ejemplo: gotea una tubería junto a la rampa del garaje.', 'recibida', 3, { urgente: true }),
        inc(2, 'ejemplo-b', 'Bloque A', 'Electricidad / iluminación', 'Ejemplo: la luz del portal parpadea por la noche.', 'recibida', 20),
        inc(3, 'ejemplo-a', 'Portal 2', 'Humedad / filtración', 'Ejemplo: mancha de humedad en el techo de la escalera, 3.º.', 'visita', 52),
        inc(4, 'ejemplo-c', 'Portal único', 'Cerrajería / puerta', 'Ejemplo: la puerta del portal no cierra bien.', 'presupuesto', 80),
        inc(5, 'ejemplo-b', 'Zona de piscina', 'Albañilería / pintura', 'Ejemplo: baldosa suelta en el acceso a la piscina.', 'en_curso', 120),
        inc(6, 'ejemplo-a', 'Portal 1', 'Atasco / bajante', 'Ejemplo: olor y atasco en la arqueta del patio.', 'en_curso', 150),
        inc(7, 'ejemplo-c', 'Portal único', 'Electricidad / iluminación', 'Ejemplo: no funciona la luz de la escalera en la 2.ª planta.', 'cerrada', 260, { fotoTrabajo: f2, factura: { nombre: 'factura-ejemplo.pdf', fecha: hace(210) } })
      ]
    };
  }

  /* Ejemplos añadidos después de la primera versión de la demo.
     Se añaden también a navegadores que ya tenían datos guardados, sin duplicar ni tocar los avisos existentes. */
  function ejemplosExtra() {
    function iso(d) { return new Date(d).toISOString(); }
    return [
      {
        claveEjemplo: 'sifon-mesada', codigo: 'INC-2026-0008', comunidadId: 'ejemplo-a', portal: 'Portal 1', tipo: 'Fontanería / fuga',
        titulo: 'Cambio de sifón bajo mesada',
        descripcion: 'Ejemplo: sifón bajo la mesada (fregadero) de la zona común deteriorado y con pérdida de agua. Sustituido por uno nuevo.',
        urgente: false, contacto: '', origen: 'administrador',
        fotoAviso: null, fotoTrabajo: 'ejemplos/cambio-sifon-bajo-mesada.jpg', estado: 'cerrada',
        creada: iso('2026-12-08T09:15:00'),
        historial: [
          { estado: 'recibida', fecha: iso('2026-12-08T09:15:00'), nota: 'Trabajo registrado por el administrador.' },
          { estado: 'en_curso', fecha: iso('2026-12-09T10:00:00'), nota: 'Cambio de sifón en marcha.' },
          { estado: 'cerrada', fecha: iso('2026-12-10T12:30:00'), nota: 'Trabajo terminado, con foto y factura HD-2026-0142.' }
        ],
        factura: { nombre: 'factura-ejemplo-cambio-sifon.pdf', url: 'ejemplos/factura-ejemplo-cambio-sifon.pdf', numero: 'HD-2026-0142', fecha: iso('2026-12-10T12:30:00') },
        ejemplo: true
      },
      {
        claveEjemplo: 'fuga-vecino', codigo: 'INC-2026-0009', comunidadId: 'ejemplo-b', portal: 'Bloque A', tipo: 'Fontanería / fuga',
        titulo: 'Fuga de agua, urgente',
        descripcion: 'Ejemplo: el vecino avisa de una fuga de agua en la rosca superior del sifón bajo el lavabo del aseo común (marcada en la foto).',
        urgente: true, contacto: '', origen: 'vecino',
        fotoAviso: 'ejemplos/averia-vecino-ejemplo.jpg', fotoTrabajo: null, factura: null, estado: 'recibida',
        creada: iso('2026-12-12T08:40:00'),
        historial: [{ estado: 'recibida', fecha: iso('2026-12-12T08:40:00'), nota: 'Aviso subido por un vecino mediante el QR. Pendiente de revisión por el administrador.' }],
        ejemplo: true
      }
    ];
  }
  function anadirEjemplosExtra(db) {
    if (!db || !Array.isArray(db.incidencias)) return false;
    var cambio = false;
    function usado(c) { return db.incidencias.some(function (i) { return i && i.codigo === c; }); }
    function maxNum() { var m = 0; db.incidencias.forEach(function (i) { var x = /^INC-\d{4}-(\d+)$/.exec(i && i.codigo || ''); if (x) m = Math.max(m, parseInt(x[1], 10)); }); return m; }
    ejemplosExtra().forEach(function (n) {
      var existe = db.incidencias.some(function (i) { return i && (i.claveEjemplo === n.claveEjemplo || (i.codigo === n.codigo && i.titulo === n.titulo)); });
      if (existe) return;
      /* Si el código ya lo usa un aviso creado en este navegador, se le da el siguiente libre para no pisarlo. */
      if (usado(n.codigo)) {
        var k = Math.max(db.contador || 0, maxNum()) + 1;
        while (usado('INC-2026-' + ('000' + k).slice(-4))) k++;
        n = JSON.parse(JSON.stringify(n)); n.codigo = 'INC-2026-' + ('000' + k).slice(-4);
      }
      db.incidencias.push(n); cambio = true;
      var num = parseInt(String(n.codigo).slice(-4), 10);
      if (!(db.contador >= num)) { db.contador = num; cambio = true; }
    });
    return cambio;
  }

  function cargar() {
    try { var r = localStorage.getItem(KEY); if (r) { var d = JSON.parse(r); if (anadirEjemplosExtra(d)) guardar(d); return d; } } catch (e) {}
    var s = semilla(); anadirEjemplosExtra(s); guardar(s); return s;
  }
  function guardar(db) { try { localStorage.setItem(KEY, JSON.stringify(db)); return true; } catch (e) { alert('No hay espacio en el navegador para guardar más fotos de la demo. Pulsa «Reiniciar datos de ejemplo».'); return false; } }
  function reiniciar() { try { localStorage.removeItem(KEY); } catch (e) {} return cargar(); }
  function comunidad(db, id) { return db.comunidades.filter(function (c) { return c.id === id; })[0]; }
  function buscar(db, codigo) { codigo = String(codigo || '').trim().toUpperCase(); return db.incidencias.filter(function (i) { return i.codigo === codigo; })[0]; }
  function estadoNombre(id) { return ESTADOS.filter(function (e) { return e.id === id; })[0].nombre; }

  function crear(datos) {
    var db = cargar(); db.contador = (db.contador || 0) + 1;
    var i = { codigo: 'INC-' + new Date().getFullYear() + '-' + ('000' + db.contador).slice(-4), comunidadId: datos.comunidadId, portal: datos.portal, tipo: datos.tipo, descripcion: datos.descripcion, urgente: !!datos.urgente, contacto: datos.contacto || '', fotoAviso: datos.fotoAviso || null, estado: 'recibida', creada: new Date().toISOString(), historial: [{ estado: 'recibida', fecha: new Date().toISOString(), nota: 'Aviso recibido por QR.' }], fotoTrabajo: null, factura: null, ejemplo: false };
    db.incidencias.unshift(i); guardar(db); return i;
  }
  /* Regla clave: una incidencia NO se puede cerrar sin foto del trabajo y sin factura. */
  function faltaParaCerrar(i) { var f = []; if (!i.fotoTrabajo) f.push('la foto del trabajo terminado'); if (!i.factura) f.push('la factura'); return f; }
  function cambiarEstado(codigo, estado, nota) {
    var db = cargar(), i = buscar(db, codigo); if (!i) return { ok: false, error: 'No existe esa incidencia.' };
    if (estado === 'cerrada') { var f = faltaParaCerrar(i); if (f.length) return { ok: false, error: 'No se puede cerrar: falta ' + f.join(' y ') + '.' }; }
    if (i.estado === estado) return { ok: true, incidencia: i };
    i.estado = estado; i.historial.push({ estado: estado, fecha: new Date().toISOString(), nota: nota || '' }); guardar(db); return { ok: true, incidencia: i };
  }
  function adjuntar(codigo, campo, valor) {
    var db = cargar(), i = buscar(db, codigo); if (!i) return false; i[campo] = valor;
    i.historial.push({ estado: i.estado, fecha: new Date().toISOString(), nota: campo === 'fotoTrabajo' ? 'Foto del trabajo adjuntada.' : 'Factura adjuntada (' + valor.nombre + ').' });
    return guardar(db);
  }
  /* Reduce la foto para que quepa en localStorage */
  function reducirImagen(file, max) {
    max = max || 900;
    return new Promise(function (ok, fail) {
      var r = new FileReader();
      r.onerror = fail;
      r.onload = function () {
        var im = new Image();
        im.onerror = fail;
        im.onload = function () {
          var k = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas');
          c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
          c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); ok(c.toDataURL('image/jpeg', 0.72));
        };
        im.src = r.result;
      };
      r.readAsDataURL(file);
    });
  }
  function fecha(iso) { try { return new Date(iso).toLocaleString('es-ES', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch (e) { return iso; } }
  function relativa(iso) { var h = Math.round((Date.now() - new Date(iso).getTime()) / 3600e3); if (h < 1) return 'hace un momento'; if (h < 24) return 'hace ' + h + ' h'; var d = Math.round(h / 24); return 'hace ' + d + (d === 1 ? ' día' : ' días'); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function baseSitio() { var C = (window.HD && HD.config) || {}; if (C.URL_SITIO && C.URL_SITIO.charAt(0) !== '[') return C.URL_SITIO.replace(/\/$/, '') + '/incidencias/'; return location.origin + location.pathname.replace(/\/[^\/]*$/, '/'); }

  g.HDINC = { ejemplosExtra: ejemplosExtra, ESTADOS: ESTADOS, TIPOS: TIPOS, cargar: cargar, guardar: guardar, reiniciar: reiniciar, comunidad: comunidad, buscar: buscar, estadoNombre: estadoNombre, crear: crear, cambiarEstado: cambiarEstado, adjuntar: adjuntar, faltaParaCerrar: faltaParaCerrar, reducirImagen: reducirImagen, fecha: fecha, relativa: relativa, esc: esc, baseSitio: baseSitio };
})(window);
