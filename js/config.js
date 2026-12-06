/* ==========================================================================
   CONFIGURACIÓN DE LA MAQUETA  ·  único archivo que hay que rellenar
   --------------------------------------------------------------------------
   Todo lo que empieza por "[" es un dato PENDIENTE y se ve resaltado en la web.
   Cuando pongas el dato real (sin corchetes), desaparece el resaltado solo.
   Solo el nombre de la empresa está decidido por ahora: «HD».
   ========================================================================== */
window.HD_CONFIG = {
  NOMBRE_EMPRESA: 'HD',

  /* Contacto y zona */
  ZONA:       'Málaga y alrededores',   // zona de servicio (confirmada)
  TELEFONO:   '696 05 05 17',           // ⚠ NÚMERO DE PRUEBA (tel:+34696050517). Sustituir por el definitivo
  WHATSAPP:   '34696050517',            // ⚠ NÚMERO DE PRUEBA (https://wa.me/34696050517). Con prefijo, solo cifras
  WHATSAPP_VISIBLE: '696 05 05 17',     // cómo se muestra el número de WhatsApp en la web
  EMAIL:      '[EMAIL]',
  DIRECCION:  '[DIRECCIÓN]',
  HORARIO:    '[HORARIO DE OFICINA]',
  URGENCIAS:  '[URGENCIAS: confirmar si existe el servicio, teléfono y horario]',
  INSTAGRAM:  '',                       // opcional: URL completa. Vacío = no se muestra

  /* Datos legales (aviso legal y privacidad) */
  TITULAR:    '[TITULAR / RAZÓN SOCIAL]',
  NIF:        '[NIF/CIF]',
  REGISTRO:   '[DATOS REGISTRALES, si procede]',

  /* Dirección pública del sitio (para los códigos QR). Vacío o [..] = se usa la dirección local */
  URL_SITIO:  '[URL DEL SITIO]',

  /* Zona de cobertura: municipios (lista confirmada por el dueño) */
  MUNICIPIOS: [
    'Málaga', 'Torremolinos', 'Benalmádena', 'Rincón de la Victoria',
    'Alhaurín de la Torre', 'Alhaurín el Grande', 'Cártama', 'Almogía',
    'Casabermeja', 'Totalán', 'Mijas', 'Fuengirola'
  ],

  /* Condiciones de la oferta 2×1 para administradores */
  CONDICIONES_2X1: '[CONDICIONES DE LA OFERTA 2×1: pendientes de definir]',

  /* Plazos de respuesta (no se prometen hasta que se definan) */
  PLAZO_RESPUESTA:   '[PLAZO DE RESPUESTA]',
  PLAZO_PRESUPUESTO: '[PLAZO DE PRESUPUESTO]'
};
