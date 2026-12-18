// Pruebas del asistente web de HD Mantenimiento · node --test tests/chatbot.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const require = createRequire(import.meta.url);
const E = require('../js/chatbot-engine.js');
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CATALOGO = '/workspace/fincas/whatsapp-bot/data/hd-catalogo.json';
const INDEX = readFileSync(path.join(RAIZ, 'index.html'), 'utf8');

function conversa(entradas, estado = E.crearEstado()) {
  const todos = [];
  let ultimo;
  for (const x of entradas) { ultimo = E.responder(estado, x); estado = ultimo.estado; todos.push(...ultimo.mensajes); }
  return { estado, ultimo, todos, textos: todos.map((m) => JSON.stringify(m)).join('\n') };
}
const textoDe = (msgs) => msgs.filter((m) => m.tipo === 'texto').map((m) => m.texto).join('\n');

test('1 · saludo inicial y chips principales', () => {
  const r = E.responder(null, { accion: 'inicio' });
  assert.match(textoDe(r.mensajes), /asistente virtual de \*\*HD Mantenimiento\*\*/);
  const et = r.chips.map((c) => c.etiqueta);
  for (const c of ['Calcular la cuota', 'Ver planes y precios', 'Tengo una urgencia', 'Pedir presupuesto']) assert.ok(et.includes(c), c);
  assert.equal(E.detectarIntencion('Buenas tardes').id, 'saludo');
});

test('2 · los planes muestran los tres precios exactos y «sin IVA»', () => {
  const r = E.responder(null, '¿Qué planes tenéis?');
  const card = r.mensajes.find((m) => m.tipo === 'planes');
  assert.ok(card);
  assert.deepEqual(card.planes.map((p) => [p.nombre, p.precio, p.minimo]), [['Básico', '1,25 €', '25 €'], ['Estándar', '2,50 €', '50 €'], ['Premium', '4 €', '100 €']]);
  assert.match(textoDe(r.mensajes), /sin IVA/);
  assert.match(card.nota, /sin IVA/);
  assert.ok(card.comun.some((c) => c.includes('+0,40 €/plaza')));
});

test('3 · la base de conocimiento coincide con hd-catalogo.json', { skip: !existsSync(CATALOGO) }, () => {
  const cat = JSON.parse(readFileSync(CATALOGO, 'utf8'));
  assert.deepEqual(E.KB.planes.map((p) => [p.nombre, p.precio_vivienda_mes_eur, p.minimo_comunidad_eur, p.hora_oficial_eur]), cat.planes.map((p) => [p.nombre, p.precio_vivienda_mes_eur, p.minimo_comunidad_eur, p.hora_oficial_eur]));
  assert.equal(E.KB.condiciones.garaje_eur_plaza_mes, cat.condiciones_planes.garaje_eur_plaza_mes);
  assert.deepEqual(E.KB.cobertura.municipios, cat.cobertura.municipios);
  assert.deepEqual(E.KB.servicios.map((s) => [s.id, s.nombre, s.descripcion]), cat.servicios.map((s) => [s.id, s.nombre, s.descripcion]));
  assert.equal(E.KB.empresa.telefono, cat.empresa.telefono);
  assert.equal(E.KB.empresa.email, cat.empresa.email);
  assert.equal(E.KB.empresa.direccion, cat.empresa.direccion);
  assert.equal(E.KB.urgencias.texto, cat.urgencias.texto);
  assert.equal(E.KB.proceso.presupuesto_plazo, cat.proceso.presupuesto_plazo);
});

test('4 · lo que incluye cada plan está publicado tal cual en index.html', () => {
  for (const p of E.KB.planes) for (const i of p.incluye) assert.ok(INDEX.includes(i), 'No está en la web: ' + i);
  for (const s of E.KB.servicios.filter((x) => x.id !== 'otros_arreglos')) assert.ok(INDEX.includes(s.descripcion), s.nombre);
});

test('5 · calculadora con texto libre: 32 viviendas y 20 plazas', () => {
  const r = E.responder(null, 'somos 32 viviendas y 20 plazas de garaje');
  const c = r.mensajes.find((m) => m.tipo === 'calculo');
  assert.ok(c);
  assert.deepEqual(c.filas.map((f) => f.totalTexto), ['48,00 €', '88,00 €', '136,00 €']);
  assert.equal(c.viviendas, 32); assert.equal(c.garajes, 20);
  assert.match(c.nota, /sin IVA/);
  assert.ok(c.acciones.some((a) => a.accion === 'presupuesto_calc'));
});

test('6 · calculadora: se aplica el mínimo por comunidad', () => {
  const f = E.calcularCuotas(10, 0);
  assert.deepEqual(f.map((x) => [x.total, x.aplicaMinimo]), [[25, true], [50, true], [100, true]]);
  const g = E.calcularCuotas(30, 5);
  assert.deepEqual(g.map((x) => x.total), [39.5, 77, 122]);
});

test('7 · calculadora guiada: viviendas → garajes → resultado', () => {
  const { ultimo, todos } = conversa([{ accion: 'calc' }, '24', '10']);
  const c = todos.find((m) => m.tipo === 'calculo');
  assert.deepEqual(c.filas.map((f) => f.total), [34, 64, 104]);
  assert.ok(ultimo.chips.some((ch) => ch.accion === 'presupuesto_calc'));
});

test('8 · calculadora guiada con «Sin garaje»', () => {
  const { todos } = conversa([{ accion: 'calc' }, '40 viviendas', { accion: 'calc_sin_garaje' }]);
  const c = todos.find((m) => m.tipo === 'calculo');
  assert.deepEqual(c.filas.map((f) => f.total), [50, 100, 160]);
  assert.equal(c.garajes, 0);
});

test('9 · fontanería (con erratas) responde servicio real y presupuesto en 48 h tras la visita', () => {
  const r = E.responder(null, 'necesito un fontanro para un atasco');
  assert.match(textoDe(r.mensajes), /Fontanería y desatascos/);
  assert.match(textoDe(r.mensajes), /48 h tras la visita/);
  assert.doesNotMatch(textoDe(r.mensajes), /€/);
});

test('10 · reformas: pequeñas obras, sin precio cerrado', () => {
  const r = E.responder(null, '¿Hacéis reformas en el portal? ¿cuánto cuesta?');
  const t = textoDe(r.mensajes);
  assert.match(t, /Pequeñas obras y reparaciones de la comunidad/);
  assert.match(t, /No te puedo dar un precio cerrado/);
  assert.match(t, /48 h tras la visita/);
});

test('11 · urgencia por fuga/inundación: llamada directa, WhatsApp urgente y «Que me llamen»', () => {
  const r = E.responder(null, 'Se está inundando el garaje, urgente!!');
  const a = r.mensajes.find((m) => m.tipo === 'acciones' && m.estilo === 'urgente');
  assert.ok(a);
  assert.equal(a.acciones[0].href, 'tel:+34605455659');
  assert.ok(a.acciones[1].href.startsWith('https://wa.me/34605455659?text='));
  assert.match(decodeURIComponent(a.acciones[1].href.split('text=')[1]), /URGENTE/);
  assert.ok(a.acciones.some((x) => x.accion === 'urgencia_callback'));
  assert.match(textoDe(r.mensajes), /24 h solo en Premium/);
});

test('12 · fuga sin más: triaje; «no, puede esperar» → fontanería', () => {
  const { todos, estado } = conversa(['tengo una fuga en el patio']);
  assert.match(textoDe(todos), /saliendo agua ahora mismo/);
  assert.equal(estado.esperando, 'fuga');
  const r = E.responder(estado, 'no, puede esperar');
  assert.match(textoDe(r.mensajes), /Fontanería y desatascos/);
  const r2 = E.responder(estado, 'sí');
  assert.ok(r2.mensajes.some((m) => m.estilo === 'urgente'));
});

test('13 · aviso urgente con devolución de llamada exige teléfono', () => {
  const { todos, estado } = conversa(['urgente: sale agua por el techo', { accion: 'urgencia_callback' }, 'Luis', 'no tengo', '622 33 44 55', 'Málaga, calle Larios 1', { accion: 'detalle_previo' }]);
  assert.match(textoDe(todos), /Necesito un teléfono/);
  const res = todos.find((m) => m.tipo === 'resumen');
  assert.ok(res && res.urgente);
  const p = E.payloadFormSubmit(estado.flujo.datos, null, 'urgencia');
  assert.equal(p['Teléfono'], '622 334 455');
  assert.match(p._subject, /^URGENTE/);
  assert.equal(p.Motivo, 'Avería urgente');
});

test('14 · portal de incidencias: explica QR + código y enlaza a incidencias/', () => {
  const r = E.responder(null, '¿Cómo avisan los vecinos de una incidencia con el QR?');
  const t = textoDe(r.mensajes);
  assert.match(t, /QR del portal/); assert.match(t, /código de seguimiento/); assert.match(t, /sin coste extra/);
  const a = r.mensajes.find((m) => m.tipo === 'acciones');
  assert.ok(a.acciones.some((x) => x.enlace === 'incidencias'));
});

test('15 · zona: municipio cubierto (con errata) y fuera de zona', () => {
  assert.equal(E.detectarMunicipio('somos de benalmadena'), 'Benalmádena');
  assert.equal(E.detectarMunicipio('en Torremolino'), 'Torremolinos');
  assert.equal(E.detectarMunicipio('Vélez-Málaga'), null);
  const r = E.responder(null, '¿Trabajáis en Mijas?');
  assert.match(textoDe(r.mensajes), /Sí, trabajamos en \*\*Mijas\*\*/);
  const r2 = E.responder(null, '¿Llegáis a Marbella?');
  assert.match(textoDe(r2.mensajes), /Marbella no está en esa lista/);
  assert.match(textoDe(r2.mensajes), /lo valora Hernán/);
});

test('16 · particular: el servicio es para comunidades y lo valora Hernán', () => {
  const r = E.responder(null, 'Quiero reformar el baño de mi piso');
  const t = textoDe(r.mensajes);
  assert.match(t, /comunidades de propietarios y sus zonas comunes/);
  assert.match(t, /lo tiene que valorar Hernán/);
  assert.doesNotMatch(t, /€/);
});

test('17 · flujo completo de presupuesto con FormSubmit y WhatsApp', () => {
  const { estado, todos } = conversa(['Quiero pedir presupuesto', 'Me llamo Marta Ruiz', { accion: 'rol', valor: 'Administrador de fincas' }, 'marta@ejemplo.com', 'Fuengirola', { accion: 'tipo', valor: 'pintura' }, 'Pintar el portal y la escalera del bloque 3']);
  const res = todos.find((m) => m.tipo === 'resumen');
  assert.ok(res);
  const campos = Object.fromEntries(res.campos);
  assert.equal(campos.Nombre, 'Marta Ruiz'); assert.equal(campos.Correo, 'marta@ejemplo.com'); assert.equal(campos.Municipio, 'Fuengirola'); assert.equal(campos.Servicio, 'Pintura de comunidades');
  assert.ok(res.acciones.some((a) => a.accion === 'enviar'));
  assert.ok(res.privacidad);
  const p = E.payloadFormSubmit(estado.flujo.datos, null, 'presupuesto');
  assert.equal(E.ENDPOINT, 'https://formsubmit.co/ajax/info@hdmantenimiento.com');
  assert.equal(p._replyto, 'marta@ejemplo.com'); assert.equal(p._template, 'table'); assert.equal(p._captcha, 'false'); assert.equal(p._honey, '');
  assert.equal(p.Motivo, 'Pedir presupuesto de una obra'); assert.equal(p.Oficio, 'Pintura de comunidades');
  assert.equal(p.Eres, 'Administrador de fincas');
  assert.ok(!('Teléfono' in p), 'sin campos vacíos');
  const ok = E.responder(estado, { accion: 'envio_ok' });
  assert.match(textoDe(ok.mensajes), /te contestamos en menos de 24 h laborables/);
  assert.equal(ok.estado.flujo, null);
});

test('18 · presupuesto desde la calculadora lleva viviendas, garaje y cuota al formulario y a WhatsApp', () => {
  const { estado, todos } = conversa(['32 viviendas y 20 plazas', { accion: 'presupuesto_calc' }, 'Pepe', { accion: 'rol', valor: 'Presidente de la comunidad' }, '+34 611 223 344', 'Rincón de la Victoria', 'nada']);
  const res = todos.find((m) => m.tipo === 'resumen');
  const wa = res.acciones.find((a) => a.estilo === 'wa').href;
  assert.ok(wa.startsWith('https://wa.me/34605455659?text='));
  const txt = decodeURIComponent(wa.split('?text=')[1]);
  assert.match(txt, /Solicitud de presupuesto/); assert.match(txt, /Nombre: Pepe/); assert.match(txt, /Teléfono: 611 223 344/);
  assert.match(txt, /Básico 48,00 € · Estándar 88,00 € · Premium 136,00 € al mes \(sin IVA\)/);
  const p = E.payloadFormSubmit(estado.flujo.datos, { viviendas: 32, garajes: 20 }, 'presupuesto');
  assert.equal(p.Motivo, 'Quiero un plan de mantenimiento');
  assert.equal(p['Número de viviendas'], '32'); assert.equal(p['Plazas de garaje'], '20');
  assert.match(p['Cuota orientativa (sin IVA)'], /sin IVA/);
});

test('19 · formato de la URL de WhatsApp (codificada y sin saltos crudos)', () => {
  const u = E.urlWhatsApp({ nombre: 'José & Cía', telefono: '611 223 344', detalle: 'Fuga ¿hoy?\nPortal 2' }, null, 'presupuesto');
  assert.match(u, /^https:\/\/wa\.me\/34605455659\?text=[^\s]+$/);
  assert.ok(u.includes('%26')); assert.ok(u.includes('%0A'));
  assert.match(decodeURIComponent(u.split('text=')[1]), /José & Cía/);
});

test('20 · error de envío ofrece WhatsApp, teléfono y correo', () => {
  const { estado } = conversa(['presupuesto', 'Ana', { accion: 'rol', valor: 'Otro' }, '600111222', 'Cártama', { accion: 'tipo', valor: 'cerrajeria' }, 'La cerradura del portal no cierra']);
  const r = E.responder(estado, { accion: 'envio_error' });
  assert.match(textoDe(r.mensajes), /No hemos podido enviar el mensaje/);
  const a = r.mensajes.find((m) => m.tipo === 'acciones');
  assert.ok(a.acciones.some((x) => x.href && x.href.startsWith('https://wa.me/34605455659')));
  assert.ok(a.acciones.some((x) => x.href === 'tel:+34605455659'));
  assert.ok(a.acciones.some((x) => x.href === 'mailto:info@hdmantenimiento.com'));
  assert.ok(r.estado.flujo, 'la solicitud se conserva para reintentar');
});

test('21 · reiniciar la sesión deja el estado limpio', () => {
  const { estado } = conversa(['32 viviendas', 'presupuesto', 'Ana']);
  const r = E.responder(estado, { accion: 'reset' });
  assert.equal(r.estado.flujo, null); assert.equal(r.estado.calc, null); assert.deepEqual(r.estado.datos, {});
  assert.match(textoDe(r.mensajes), /asistente virtual/);
});

test('22 · cancelar el flujo con «cancelar»', () => {
  const { estado, ultimo } = conversa(['quiero un presupuesto', 'cancelar']);
  assert.equal(estado.flujo, null);
  assert.match(textoDe(ultimo.mensajes), /lo dejamos aquí/);
});

test('23 · fallback guía sin callejón sin salida y ofrece contacto al segundo intento', () => {
  const { ultimo, todos } = conversa(['xyzzy plif', 'blorp']);
  assert.match(textoDe(todos), /No estoy seguro de haberte entendido/);
  assert.ok(ultimo.chips.length >= 4);
  assert.ok(ultimo.mensajes.some((m) => m.tipo === 'acciones' && m.acciones.some((a) => a.href === 'tel:+34605455659')));
});

test('24 · FAQs del catálogo: horario, factura, permanencia, garaje, no incluye', () => {
  assert.match(textoDe(E.responder(null, '¿Qué horario tenéis?').mensajes), /lunes a viernes de 8:00 a 20:00/);
  assert.match(textoDe(E.responder(null, '¿A nombre de quién va la factura?').mensajes), /nombre de la comunidad/);
  assert.match(textoDe(E.responder(null, '¿Hay permanencia?').mensajes), /avisando con 30 días/);
  assert.match(textoDe(E.responder(null, '¿El garaje se cobra?').mensajes), /0,40 € por plaza y mes, sin IVA/);
  assert.match(textoDe(E.responder(null, '¿Incluye el ascensor?').mensajes), /no incluyen ascensor/);
  assert.match(textoDe(E.responder(null, '¿Atendéis urgencias el sábado?').mensajes), /sábados de 9:00 a 14:00/);
});

test('25 · extracción de entidades: teléfono, email, viviendas y garajes', () => {
  assert.equal(E.extraerTelefono('llamadme al +34 605-455-659'), '605 455 659');
  assert.equal(E.extraerTelefono('0034 611223344'), '611 223 344');
  assert.equal(E.extraerTelefono('tengo 32 viviendas'), null);
  assert.equal(E.extraerEmail('escribe a Ana.Lopez@Correo.es por favor'), 'ana.lopez@correo.es');
  assert.equal(E.extraerViviendas('una comunidad de 45 pisos'), 45);
  assert.equal(E.extraerGarajes('garaje con 12 plazas'), 12);
  assert.equal(E.extraerGarajes('no tenemos garaje'), 0);
});

test('26 · enlaces relativos correctos en portada y subcarpetas', () => {
  assert.equal(E.resolverEnlace('planes', { raiz: '/', enPortada: true }), '#planes');
  assert.equal(E.resolverEnlace('planes', { raiz: 'https://hdmantenimiento.com/', enPortada: false }), 'https://hdmantenimiento.com/index.html#planes');
  assert.equal(E.resolverEnlace('incidencias', { raiz: 'https://hdmantenimiento.com/', enPortada: true }), 'https://hdmantenimiento.com/incidencias/');
  assert.equal(E.resolverEnlace('contacto', { raiz: '/', enPortada: true }), '#presupuesto');
  for (const id of ['planes', 'servicios', 'presupuesto', 'zona', 'faq']) assert.ok(INDEX.includes('id="' + id + '"'), 'existe #' + id);
  for (const f of ['incidencias/index.html', 'incidencias/aviso.html', 'incidencias/seguimiento.html', 'privacidad.html', 'propietarios.html']) assert.ok(existsSync(path.join(RAIZ, f)), f);
});

test('27 · sin datos inventados: todos los importes en € salen de la web o del cálculo', () => {
  const PERMITIDOS = new Set(['1,25 €', '2,50 €', '4 €', '0,40 €', '25 €', '50 €', '100 €', '30 €', '27 €', '80 €']);
  const guiones = [
    [{ accion: 'inicio' }], ['planes'], ['cuánto cuesta el plan estándar'], ['precio de un cerrajero'], ['urgencias'], ['se ha reventado una tubería'],
    [{ accion: 'servicios' }], ['qr'], ['zona'], ['hablar con una persona'], ['¿qué no incluye?'], ['iva'], ['¿cómo trabajáis?'], ['mi casa tiene humedad'],
    ['somos 32 viviendas y 20 plazas de garaje'], ['12 viviendas'], [{ accion: 'calc' }, '24', '10']
  ];
  const PROHIBIDO = /(años de experiencia|reseñas|valoraciones|estrellas|opiniones|clientes satisfechos|garantía de|certificad|homologad|precio cerrado de \d|desde \d+ € la reforma)/i;
  for (const g of guiones) {
    const { todos } = conversa(g);
    const calcs = todos.filter((m) => m.tipo === 'calculo').flatMap((m) => m.filas.flatMap((f) => [f.totalTexto]));
    const textos = JSON.stringify(todos.map((m) => { const c = { ...m }; delete c.acciones; return c; }));
    for (const imp of textos.match(/\d+(?:,\d+)? €/g) || []) assert.ok(PERMITIDOS.has(imp) || calcs.includes(imp), 'Importe no publicado: ' + imp + ' en ' + JSON.stringify(g));
    assert.doesNotMatch(textos, PROHIBIDO);
  }
});

test('28 · el teléfono y el correo son siempre los oficiales', () => {
  const { textos } = conversa(['contacto']);
  const tels = textos.match(/\b\d{3} \d{3} \d{3}\b/g) || [];
  assert.ok(tels.length > 0);
  for (const t of tels) assert.equal(t, '605 455 659');
  for (const m of textos.match(/[\w.+-]+@[\w-]+\.[\w.]+/g) || []) assert.equal(m, 'info@hdmantenimiento.com');
});

test('29 · el motor es puro: no muta el estado recibido', () => {
  const s = E.crearEstado();
  const copia = JSON.stringify(s);
  E.responder(s, 'somos 30 viviendas');
  assert.equal(JSON.stringify(s), copia);
});

test('30 · intención detectada sin acentos ni mayúsculas', () => {
  assert.equal(E.detectarIntencion('CUANTO CUESTA EL PLAN BASICO').id, 'planes');
  assert.equal(E.detectarIntencion('quiero hablar con hernan').id, 'humano');
  assert.equal(E.detectarIntencion('la luz del portal no funciona').servicio, 'electricidad');
  assert.equal(E.detectarIntencion('hay una gotera en la azotea').servicio, 'cubiertas');
  assert.equal(E.detectarIntencion('presupuesto para pintar la escalera').id, 'presupuesto');
});


/* =================== v2 · saludo personalizado, tuteo, NLU coloquial, capa LLM y configuración =================== */
const ultimoTexto = (r) => textoDe(r.mensajes);

test('31 · saludo sin nombre: tuteo y fórmula fija', () => {
  for (const s of ['hola', 'Buenas', 'qué tal', '¡Hola! ¿qué tal?', 'buenos días']) {
    const r = E.responder(null, s);
    assert.equal(ultimoTexto(r), '¡Hola! ¿Cómo estás? ¿En qué puedo ayudarte?', s);
  }
});

test('32 · «Hola, soy Nicolás» → «Hola Nicolás, ¿cómo estás? ¿En qué puedo ayudarte?» y se recuerda', () => {
  const r = E.responder(null, 'Hola, soy Nicolás');
  assert.equal(ultimoTexto(r), 'Hola Nicolás, ¿cómo estás? ¿En qué puedo ayudarte?');
  assert.equal(r.estado.datos.nombre, 'Nicolás');
  const r2 = E.responder(r.estado, 'buenas');
  assert.equal(ultimoTexto(r2), 'Hola Nicolás, ¿cómo estás? ¿En qué puedo ayudarte?');
});

test('33 · el nombre se recuerda si se dice en cualquier momento («me llamo…», flujo de presupuesto)', () => {
  let { estado } = conversa(['me llamo Lucía Pérez']);
  assert.equal(estado.datos.nombre, 'Lucía Pérez');
  ({ estado } = conversa(['quiero un presupuesto', 'Andrés', { accion: 'cancelar' }]));
  assert.equal(E.responder(estado, 'hola').mensajes[0].texto, 'Hola Andrés, ¿cómo estás? ¿En qué puedo ayudarte?');
  assert.equal(E.analizarSaludo('soy de Mijas').nombre, null);
  assert.equal(E.analizarSaludo('soy administrador de fincas').nombre, null);
  assert.equal(E.analizarSaludo('soy el presidente').nombre, null);
});

test('34 · saludo con pregunta: saluda por el nombre y responde a la pregunta', () => {
  const r = E.responder(null, 'Buenas, soy Pedro y tenemos una fuga en el garaje');
  assert.equal(r.mensajes[0].texto, 'Hola Pedro, ¿cómo estás?');
  assert.match(ultimoTexto(r), /saliendo agua ahora mismo/);
  assert.equal(r.estado.datos.nombre, 'Pedro');
});

test('35 · tuteo en todo el motor y en la configuración por defecto (nunca «usted»)', () => {
  const src = readFileSync(path.join(RAIZ, 'js/chatbot-engine.js'), 'utf8');
  const literales = (src.match(/'(?:[^'\\]|\\.)*'/g) || []).join('\n');
  assert.doesNotMatch(literales, /\b(usted|ustedes|disculpe|indíqueme|le ayudo|desea)\b/i);
  assert.doesNotMatch(JSON.stringify(E.configPorDefecto()), /\busted\b/i);
});

test('36 · NLU coloquial sin palabras clave exactas', () => {
  const casos = [
    ['se nos está saliendo el agua por el techo del garaje', (r) => r.mensajes.some((m) => m.estilo === 'urgente')],
    ['oye, ¿cuánto nos saldría el mantenimiento para un bloque de 18 pisos?', (r) => r.mensajes.some((m) => m.tipo === 'calculo' && m.viviendas === 18)],
    ['¿cómo pueden los vecinos dar parte de una avería?', (r) => /QR del portal/.test(textoDe(r.mensajes))],
    ['se ha fundido la luz de la escalera', (r) => /Electricidad de zonas comunes/.test(textoDe(r.mensajes))],
    ['¿me pasas con alguien?', (r) => r.mensajes.some((m) => m.tipo === 'acciones' && m.acciones.some((a) => a.href === 'tel:+34605455659'))],
    ['¿podéis venir a echar un vistazo a la fachada?', (r) => r.estado.flujo && r.estado.flujo.tipo === 'presupuesto']
  ];
  for (const [t, ok] of casos) assert.ok(ok(E.responder(null, t)), t);
});

test('37 · pregunta doble: calculadora + municipio en el mismo mensaje', () => {
  const r = E.responder(null, '¿Cuánto saldría para 20 viviendas? ¿Trabajáis en Mijas?');
  assert.match(textoDe(r.mensajes), /Sí, trabajamos en \*\*Mijas\*\*/);
  assert.deepEqual(r.mensajes.find((m) => m.tipo === 'calculo').filas.map((f) => f.totalTexto), ['25,00 €', '50,00 €', '100,00 €']);
});

test('38 · contrato LLM: la intención la pone el modelo, las cifras las calcula el motor', () => {
  const llm = { reply: 'Te sale por 999 € al mes', intent: 'calculo', extracted: { name: 'nicolás', viviendas: 32, garajes: 20, municipio: 'Torremolinos', urgent: false }, action: 'show_calculator' };
  const r = E.responder(null, { texto: 'pues mira, somos un edificio grandecito y queremos saber qué nos costaría lo vuestro', llm });
  assert.equal(r.fuente, 'llm');
  const c = r.mensajes.find((m) => m.tipo === 'calculo');
  assert.deepEqual(c.filas.map((f) => f.totalTexto), ['48,00 €', '88,00 €', '136,00 €']);
  assert.doesNotMatch(JSON.stringify(r.mensajes), /999/);
  assert.equal(r.estado.datos.nombre, 'Nicolás');
  assert.match(textoDe(r.mensajes), /Torremolinos/);
});

test('39 · contrato LLM: urgencia, incidencias y presupuesto se pintan con las tarjetas deterministas', () => {
  const base = { reply: '', extracted: {}, action: 'none' };
  let r = E.responder(null, { texto: 'esto es un desastre, hay agua por la escalera', llm: { ...base, intent: 'general', extracted: { urgent: true } } });
  assert.ok(r.mensajes.find((m) => m.estilo === 'urgente').acciones.some((a) => a.href === 'tel:+34605455659'));
  r = E.responder(null, { texto: 'lo del cartelito ese del portal', llm: { ...base, intent: 'incidencias', action: 'show_incidencias' } });
  assert.ok(r.mensajes.some((m) => m.tipo === 'acciones' && m.acciones.some((a) => a.enlace === 'incidencias')));
  r = E.responder(null, { texto: 'mandadme a alguien', llm: { ...base, intent: 'presupuesto', action: 'start_quote' } });
  assert.equal(r.estado.flujo.tipo, 'presupuesto');
  r = E.responder(null, { texto: 'holaaa', llm: { ...base, intent: 'saludo', extracted: { name: 'Marta' } } });
  assert.equal(textoDe(r.mensajes), 'Hola Marta, ¿cómo estás? ¿En qué puedo ayudarte?');
});

test('40 · respuestas libres del LLM: se descartan si inventan importes, teléfonos o usan «usted»', () => {
  assert.equal(E.replySegura('Claro, mándanos las fotos por WhatsApp al 605 455 659.'), 'Claro, mándanos las fotos por WhatsApp al 605 455 659.');
  assert.equal(E.replySegura('El arreglo cuesta 45 €.'), null);
  assert.equal(E.replySegura('Llama al 600 111 222.'), null);
  assert.equal(E.replySegura('Si usted lo desea, le llamamos.'), null);
  assert.ok(E.replySegura('El plan Básico va a 1,25 € por vivienda.'));
  const r = E.responder(null, { texto: '¿os puedo mandar fotos?', llm: { intent: 'general', reply: 'Sí, usted puede.', extracted: {}, action: 'none' } });
  assert.equal(r.fuente, 'local');
  assert.equal(E.validarLLM('no es json'), null);
  assert.equal(E.validarLLM({ intent: 'hackear' }), null);
  assert.deepEqual(E.validarLLM({ intent: 'calculo', extracted: { viviendas: '-3', garajes: 'x', name: '<script>' } }).extracted, { name: null, viviendas: null, garajes: null, municipio: null, urgent: false });
});

test('41 · llamarLLM: tiempo límite, error de red y HTTP 500 → null (responde el motor local)', async () => {
  const t0 = Date.now();
  assert.equal(await E.llamarLLM('http://x/api/chat', {}, { fetch: () => new Promise(() => {}), timeoutMs: 150 }), null);
  assert.ok(Date.now() - t0 < 1000);
  assert.equal(await E.llamarLLM('http://x/api/chat', {}, { fetch: () => Promise.reject(new Error('red')) }), null);
  assert.equal(await E.llamarLLM('http://x/api/chat', {}, { fetch: async () => ({ ok: false, status: 500, json: async () => ({}) }) }), null);
  assert.equal(await E.llamarLLM('', {}), null);
  const ok = await E.llamarLLM('http://x/api/chat', { message: 'hola' }, { fetch: async (u, init) => { assert.equal(init.method, 'POST'); return { ok: true, json: async () => ({ intent: 'saludo', reply: '', extracted: {}, action: 'none' }) }; } });
  assert.equal(ok.intent, 'saludo');
  const fallo = E.responder(null, 'somos 32 viviendas y 20 plazas de garaje');
  assert.equal(fallo.fuente, 'local');
  assert.ok(fallo.mensajes.some((m) => m.tipo === 'calculo'));
});

test('42 · debeUsarLLM y payload: no se consulta en pasos guiados ni en saludos; el estado viaja al proxy', () => {
  assert.equal(E.debeUsarLLM(E.crearEstado(), 'hola, soy Nicolás'), false);
  assert.equal(E.debeUsarLLM(E.crearEstado(), 'qué me cobráis por arreglar lo del portal'), true);
  const { estado } = conversa(['32 viviendas y 20 plazas', 'quiero presupuesto']);
  assert.equal(E.debeUsarLLM(estado, 'Ana'), false);
  const p = E.payloadLLM({ ...E.crearEstado(), datos: { nombre: 'Nicolás' }, calc: { viviendas: 32, garajes: 20 } }, [{ de: 'yo', texto: 'hola' }], '¿y en Mijas?');
  assert.equal(p.state.clientName, 'Nicolás');
  assert.match(p.state.lastCalculation.cuotas, /48,00 €/);
  assert.deepEqual(p.history, [{ role: 'user', content: 'hola' }]);
});

test('43 · configuración del panel: precios, garaje, IVA, saludos y flujos se aplican en vivo', () => {
  try {
    E.aplicarConfig({ calculadora: { planes: [{ id: 'basico', precioVivienda: 1.5, minimo: 30 }], garajePlaza: 0.5, etiquetaIva: 'IVA no incluido' }, respuestas: { saludoSinNombre: '¡Hola! ¿Qué tal todo? ¿En qué te ayudo?' } });
    const c = E.responder(null, '32 viviendas y 20 plazas').mensajes.find((m) => m.tipo === 'calculo');
    assert.equal(c.filas[0].totalTexto, '58,00 €');
    assert.equal(c.iva, 'IVA no incluido');
    assert.equal(ultimoTexto(E.responder(null, 'hola')), '¡Hola! ¿Qué tal todo? ¿En qué te ayudo?');
    E.aplicarConfig({ flujos: { urgencias: { activo: false }, presupuesto: { activo: false, emailFormSubmit: 'otro@hdmantenimiento.com' } } });
    assert.equal(E.ENDPOINT, 'https://formsubmit.co/ajax/otro@hdmantenimiento.com');
    const u = E.responder(null, 'urgente, se inunda el portal');
    assert.ok(!u.mensajes.some((m) => m.estilo === 'urgente'));
    assert.match(ultimoTexto(u), /hablar directamente con Hernán/);
    assert.equal(E.responder(null, { accion: 'presupuesto' }).estado.flujo, null);
  } finally { E.aplicarConfig(null); }
  assert.equal(E.calcularCuotas(32, 20)[0].totalTexto, '48,00 €');
  assert.equal(E.ENDPOINT, 'https://formsubmit.co/ajax/info@hdmantenimiento.com');
});

// ---- Resumen de la solicitud: envío escrito y aviso de cookies (corrección 18/12/2026) ----
function hastaResumen(extra = []) {
  return conversa([{ accion: 'presupuesto' }, 'Ana', 'Administrador', '600000000', 'Málaga', 'fontanería', 'fuga en el portal', ...extra]);
}

test('44 · en el resumen, pedir por escrito que se envíe marca el envío y conserva los datos', () => {
  const base = hastaResumen();
  assert.equal(base.estado.flujo.paso, 'resumen');
  for (const t of ['enviar', 'envíalo', 'sí, envíalo', 'manda la ficha', 'enviar la ficha', 'Enviar solicitud', 'quiero enviar la solicitud', 'mandar solicitud', 'envíala', 'vale, envíalo']) {
    const r = E.responder(base.estado, t);
    assert.equal(r.enviarSolicitud, true, t);
    assert.equal(r.estado.flujo.paso, 'resumen', t);
    assert.equal(r.estado.flujo.datos.telefono, '600 000 000', t);
    assert.equal(r.estado.flujo.datos.nombre, 'Ana', t);
    assert.ok(!/No estoy seguro/.test(textoDe(r.mensajes)), t);
  }
  assert.equal(E.responder(base.estado, { accion: 'enviar' }).enviarSolicitud, true);
});

test('45 · en el resumen, otra pregunta se responde y siguen disponibles «Enviar solicitud» y «Corregir datos»', () => {
  const base = hastaResumen();
  for (const t of ['¿cuánto cuesta el plan básico?', 'no la envíes', 'hola', 'asdfgh qwerty']) {
    const r = E.responder(base.estado, t);
    assert.ok(!r.enviarSolicitud, t);
    assert.equal(r.estado.flujo.paso, 'resumen', t);
    assert.equal(r.estado.flujo.datos.telefono, '600 000 000', t);
    assert.ok(!r.estado.flujo.pausado, t);
    const et = r.chips.map((c) => c.etiqueta);
    assert.ok(et.includes('Enviar solicitud') && et.includes('Corregir datos'), t + ' → ' + et.join(','));
  }
  const p = E.responder(base.estado, '¿cuánto cuesta el plan básico?');
  assert.match(textoDe(p.mensajes), /Básico/);
  // después de preguntar, «enviar» sigue enviando
  const e2 = E.responder(p.estado, 'enviar');
  assert.equal(e2.enviarSolicitud, true);
  assert.equal(e2.estado.flujo.datos.telefono, '600 000 000');
  // «resumen» vuelve a mostrar la ficha
  const v = E.responder(p.estado, 'resumen');
  assert.ok(v.mensajes.some((m) => m.tipo === 'resumen'));
});

test('46 · tras enviar, repetir «enviar» no vuelve a enviar; con datos incompletos no se envía', () => {
  const base = hastaResumen();
  const ok = E.responder(base.estado, { accion: 'envio_ok' });
  assert.equal(ok.estado.flujo, null);
  assert.ok(!E.responder(ok.estado, 'enviar').enviarSolicitud);
  assert.ok(!E.responder(null, 'enviar').enviarSolicitud);
  const incompleto = JSON.parse(JSON.stringify(base.estado));
  delete incompleto.flujo.datos.telefono;
  const r = E.responder(incompleto, 'enviar');
  assert.ok(!r.enviarSolicitud);
  assert.equal(r.estado.flujo.paso, 'contacto');
});

test('47 · el aviso de cookies no tapa el asistente y las versiones minificadas están al día', () => {
  const css = readFileSync(path.join(RAIZ, 'css/chatbot.css'), 'utf8');
  const cssMin = readFileSync(path.join(RAIZ, 'css/chatbot.min.css'), 'utf8');
  assert.match(css, /--hdc-cookies/);
  assert.match(cssMin, /--hdc-cookies/);
  const ui = readFileSync(path.join(RAIZ, 'js/chatbot-ui.js'), 'utf8');
  const uiMin = readFileSync(path.join(RAIZ, 'js/chatbot-ui.min.js'), 'utf8');
  assert.match(ui, /--hdc-cookies/);
  assert.match(uiMin, /--hdc-cookies/);
  assert.match(ui, /r\.enviarSolicitud/);
  assert.match(uiMin, /enviarSolicitud/);
  assert.match(readFileSync(path.join(RAIZ, 'js/chatbot-engine.min.js'), 'utf8'), /enviarSolicitud/);
});
