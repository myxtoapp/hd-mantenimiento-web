/* ==========================================================================
   CONFIGURACIÓN DE LA WEB  ·  datos de contacto y datos legales en un solo sitio
   --------------------------------------------------------------------------
   Lo que pongas aquí se rellena solo en toda la web (portada, pie, páginas
   legales, botones de llamar y de WhatsApp, cartel QR de la demo).
   ========================================================================== */
window.HD_CONFIG = {
  NOMBRE_EMPRESA: 'HD Mantenimiento',

  /* Contacto y zona */
  ZONA:       'Málaga y alrededores',
  TELEFONO:   '+34 605 455 659',        // tel:+34605455659
  WHATSAPP:   '34605455659',            // https://wa.me/34605455659 (con prefijo, solo cifras)
  WHATSAPP_VISIBLE: '+34 605 455 659',  // cómo se muestra el número de WhatsApp en la web
  EMAIL:      'info@hdmantenimiento.com',
  DIRECCION:  'Calle Aly 8, bajo derecha',
  HORARIO:    'Avisos de lunes a viernes de 8:00 a 20:00 — el QR recoge avisos las 24 h. Trabajos de 8:00 a 18:00.',
  URGENCIAS:  'Urgencias: sábados de 9:00 a 14:00, y 24 h solo en Premium. Salida fuera de horario: 80 € en Básico y Estándar, incluida en Premium.',
  INSTAGRAM:  'https://www.instagram.com/mantenimientohd',

  /* Datos legales (aviso legal, privacidad, cookies y pie) */
  TITULAR:    'Hernán Durruty',
  NIF:        'Z3295333J',

  /* Dirección pública del sitio (para los códigos QR de la demo) */
  URL_SITIO:  'https://hdmantenimiento.com',

  /* Zona de cobertura: municipios */
  MUNICIPIOS: [
    'Málaga', 'Torremolinos', 'Benalmádena', 'Fuengirola', 'Mijas',
    'Rincón de la Victoria', 'Alhaurín de la Torre',
    'Alhaurín el Grande', 'Cártama', 'Almogía', 'Casabermeja', 'Totalán'
  ],

  /* Páginas locales por municipio */
  MUNICIPIOS_URLS: {
    'Málaga': 'mantenimiento-comunidades-malaga.html',
    'Torremolinos': 'mantenimiento-comunidades-torremolinos.html',
    'Benalmádena': 'mantenimiento-comunidades-benalmadena.html',
    'Fuengirola': 'mantenimiento-comunidades-fuengirola.html',
    'Mijas': 'mantenimiento-comunidades-mijas.html',
    'Rincón de la Victoria': 'mantenimiento-comunidades-rincon-de-la-victoria.html',
    'Alhaurín de la Torre': 'mantenimiento-comunidades-alhaurin-de-la-torre.html'
  },

  /* Plazos */
  PLAZO_RESPUESTA:   '24–48 h laborables según plan',
  PLAZO_PRESUPUESTO: '48 h tras la visita'
};

/* ==========================================================================
   ASISTENTE (chat) · capa de lenguaje opcional
   Déjalo vacío hasta publicar el proxy (ver /workspace/fincas/chatbot-llm-proxy/README.md).
   En local (127.0.0.1) el chat usa solo http://127.0.0.1:8788 si está arrancado.
   Ejemplo: llmEndpoint: 'https://hd-chat.TU-CUENTA.workers.dev/api/chat'
   ========================================================================== */
window.HD_CHATBOT_CONFIG = window.HD_CHATBOT_CONFIG || {
  llmEndpoint:    '',   // POST del proxy LLM; vacío = solo motor local
  configEndpoint: ''    // GET de la configuración pública; vacío = se deduce de llmEndpoint
};
