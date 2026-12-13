# HD Mantenimiento · web (borrador local, sin publicar los cambios del Bloque 1)

Web estática (HTML + CSS + JS, sin dependencias ni CDN) para HD Mantenimiento: mantenimiento y arreglo de fincas y comunidades de propietarios, con una demo clicable de la herramienta de incidencias.

## Cómo abrirla
    cd /workspace/fincas/web
    python3 -m http.server 8780 --bind 127.0.0.1
    # Inicio:        http://127.0.0.1:8780/
    # Demo:          http://127.0.0.1:8780/incidencias/
(El puerto es libre; usa cualquiera que no esté ocupado.)

## Archivos
- `index.html` … inicio (hero, servicios, planes de mantenimiento, presidentes y vecinos, cómo trabajamos, zona, preguntas, formulario de contacto).
- `propietarios.html` … servicio para propietarios.
- `aviso-legal.html`, `privacidad.html`, `cookies.html` … páginas legales con los datos del titular.
- `css/estilo.css` … estilos de la web · `css/incidencias.css` … estilos de la demo.
- `js/config.js` … **datos de contacto y legales** (teléfono, WhatsApp, email, dirección, horario, urgencias, titular, NIF, plazos, municipios). Se rellenan solos en toda la web.
- `js/comun.js` (aplica la config, menú, aviso de cookies y pie legal mínimo) · `js/principal.js` (formulario con envío real, botones de los planes, vídeo del hero) · `js/iconos.js`, `js/qr.js`.
- `incidencias/` … demo: `index.html`, `aviso.html`, `seguimiento.html`, `panel.html`, `cartel.html`. Datos y lógica en `incidencias/js/almacen.js`.

## Formulario de contacto
Envía con `fetch` a https://formsubmit.co/ajax/info@hdmantenimiento.com (asunto «Nuevo mensaje desde hdmantenimiento.com», tabla, sin captcha, campo trampa `_honey`). La primera vez, FormSubmit envía a info@hdmantenimiento.com un correo de activación: hay que pulsar el enlace una vez (el buzón tiene que existir). Hasta entonces el formulario muestra el aviso de error con el teléfono y el correo.

## Aviso de cookies
Banner en todas las páginas (inyectado desde `js/comun.js`), con «Aceptar» y «Solo necesarias». Guarda la elección en localStorage (clave `hd_cookies`). La web no usa cookies publicitarias ni de seguimiento.

## Demo de incidencias
- Datos de ejemplo (3 comunidades, 7 avisos) marcados «Ejemplo». Se guardan en localStorage (clave `hd_incidencias_demo_v1`). «Reiniciar datos de ejemplo» en `incidencias/index.html`.
- Flujo: QR → `aviso.html?c=ejemplo-a&p=Portal 2` → código `INC-AAAA-NNNN` → `seguimiento.html` → `panel.html`.
- Estados: recibida → visita → presupuesto → en curso → cerrada. **No se puede cerrar sin foto del trabajo y sin factura** (regla en `almacen.js`).

## Identidad
Paleta #12263F (azul marino) / #D4984C (dorado; #8C5D22 para texto sobre claro) / #FBF1E3 y #F8EBD7 (tintes cálidos) / #5B6B7F / #EDF1F5. Sora + Inter autoalojadas en `fonts/`. Logos en `img/`, vídeo del hero en `media/`.

## Asistente web (chat)
Chat flotante en todas las páginas públicas y en `incidencias/index.html` (no en aviso, seguimiento, panel ni cartel de la demo).
- `js/chatbot-engine.js` … motor sin DOM ni red (también se carga en Node). Base de conocimiento copiada de esta web y de `whatsapp-bot/data/hd-catalogo.json`: si cambian precios o servicios, cámbialos también aquí (la prueba 3 avisa si no coinciden).
- `js/chatbot-ui.js` + `css/chatbot.css` … interfaz. Guarda la conversación en sessionStorage (clave `hd_asistente_v1`).
- Envío de solicitudes con FormSubmit (`https://formsubmit.co/ajax/info@hdmantenimiento.com`, igual que el formulario) y botón «Enviar resumen por WhatsApp» (wa.me/34605455659).
- Pruebas: `node --test tests/chatbot.test.mjs`
