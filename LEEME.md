# HD · maqueta (borrador local, sin publicar)

Web estática (HTML + CSS + JS, sin dependencias ni CDN) para una empresa de mantenimiento y arreglo de
fincas y comunidades, con una demo clicable de herramienta de incidencias.

## Cómo abrirla
    cd /workspace/fincas/web
    python3 -m http.server 8780 --bind 127.0.0.1
    # Inicio:        http://127.0.0.1:8780/
    # Demo:          http://127.0.0.1:8780/incidencias/
(El puerto es libre; usa cualquiera que no esté ocupado.)

## Archivos
- `index.html` … página de inicio (hero, servicios, administradores 2×1, presidentes y vecinos, cómo trabajamos, zona, trabajos, FAQ, formulario).
- `aviso-legal.html`, `privacidad.html`, `cookies.html` … esqueletos legales.
- `css/estilo.css` … estilos de la web · `css/incidencias.css` … estilos de la demo.
- `js/config.js` … **único archivo con los datos a rellenar** (todo lo que empieza por `[` es pendiente y sale resaltado).
- `js/comun.js` (aplica la config), `js/principal.js` (formulario, solo front-end), `js/iconos.js` (iconos SVG propios), `js/qr.js` (generador de QR propio).
- `incidencias/` … demo: `index.html` (cómo funciona), `aviso.html` (vecino), `seguimiento.html`, `panel.html` (administrador), `cartel.html` (cartel QR imprimible). Datos y lógica en `incidencias/js/almacen.js`.

## Demo de incidencias
- Datos de ejemplo (3 comunidades, 7 avisos) marcados «Ejemplo». Se guardan en `localStorage` de tu navegador (clave `hd_incidencias_demo_v1`). «Reiniciar datos de ejemplo» en `incidencias/index.html`.
- Flujo: QR → `aviso.html?c=ejemplo-a&p=Portal 2` → código `INC-AAAA-NNNN` → `seguimiento.html` → `panel.html`.
- Estados: recibida → visita → presupuesto → en curso → cerrada. **No se puede cerrar sin foto del trabajo y sin factura** (regla en `almacen.js`, función `cambiarEstado`).
- La foto se reduce y se guarda en el navegador. De la factura solo se guarda el nombre del archivo.
- El QR del cartel apunta a la dirección actual (en local solo funciona en ese ordenador). Con la web publicada, pon la dirección real en `URL_SITIO`.

## Por rellenar (en `js/config.js`)
NOMBRE_EMPRESA está decidido: «HD». Pendientes: ZONA, TELEFONO, WHATSAPP (con prefijo, solo cifras), EMAIL, DIRECCION, HORARIO, URGENCIAS, INSTAGRAM (opcional), TITULAR, NIF, REGISTRO, URL_SITIO, MUNICIPIOS (lista), CONDICIONES_2X1, PLAZO_RESPUESTA, PLAZO_PRESUPUESTO.
Además, en el HTML hay textos marcados `[...]` que no están en la config: `[CONFIRMAR LISTA DE OFICIOS]` (home, servicios), las tres tarjetas de «Trabajos realizados» (`[Tipo de trabajo]`, `[Descripción…]`) y los huecos de las páginas legales.

## Textos propuestos a validar con el propietario
Los oficios de la lista de servicios, las respuestas de las FAQ (presupuesto previo, factura a nombre de la comunidad, varias comunidades por administrador), y los 5 pasos de «Cómo trabajamos» están redactados como propuesta a partir de la idea del negocio. Ninguno incluye cifras, precios, certificaciones, opiniones ni promesas de horario.

## No incluye
Backend, envío real del formulario, cookies/analítica, fotos reales, publicación, dominio ni DNS.

## Identidad v2 (Ligadura HD)
- Paleta #12263F / #D4984C (dorado de los flyers; #8C5D22 para texto sobre claro) / #5B6B7F / #EDF1F5; Sora + Inter autoalojadas en `fonts/`. Logos en `img/`, vídeo del hero en `media/` (v3 pala→logo, 60 fps original en branding/ronda-4/video).
- `propietarios.html` = «Servicio para propietarios» (+ teaser en la home). Teléfono y WhatsApp: **número de prueba** 696 05 05 17 (config.js). ZONA = «Málaga y alrededores».
- Solo local: `python3 -m http.server 8781 --bind 127.0.0.1`. No publicado. Copia de la versión anterior: /workspace/fincas/web-ronda1-backup
