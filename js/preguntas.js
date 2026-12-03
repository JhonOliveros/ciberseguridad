/**
 * ╔══════════════════════════════════════════════════════════════════════════════╗
 * ║  PREGUNTAS DEL JUEGO — este es el archivo que se edita para cambiar el test  ║
 * ╚══════════════════════════════════════════════════════════════════════════════╝
 *
 * Cada partida sortea 3 preguntas de esta lista (config.js → escenariosPorPartida), así que
 * puedes tener 6, 10 o 30: entre más haya, menos se repiten entre una persona y otra.
 *
 * CÓMO EDITAR (no hace falta saber programar, solo respetar las comillas y las comas):
 *   1. Copia una pregunta completa (de "{" a "}," ) y pégala al final de la lista.
 *   2. Cambia los textos. Los textos van entre comillas simples '...'. Si el texto lleva una
 *      comilla simple (') escríbela así: \'  — o usa comillas «angulares».
 *   3. Guarda y ejecuta VALIDAR-PREGUNTAS.bat: te dice, en español, qué falta o qué está mal.
 *   4. Reinicia el juego (INICIAR-JUEGO.bat) y recarga la página.
 *
 * QUÉ SIGNIFICA CADA CAMPO
 *   id          Nombre corto único, sin espacios ni tildes (ej. 'correo-factura').
 *   categoria   Etiqueta que se ve arriba de la pregunta (ej. 'Correo electrónico').
 *   icono       Un emoji.
 *   titulo      Nombre interno de la situación (sale en el repaso final).
 *   detalles    Datos de la situación en pares { k: 'etiqueta', v: 'valor' } (al menos uno).
 *   cuerpo      Párrafos que describen la situación (al menos uno).
 *   adjunto     (opcional) nombre de un archivo adjunto.
 *   pregunta    La pregunta que se le hace a la persona.
 *   opciones    Entre 2 y 4 respuestas. Debe haber AL MENOS una segura (riesgo: false) y
 *               una insegura (riesgo: true). Cada una lleva su "leccion", que se muestra al final.
 *   hackExito   Línea que escribe el "hacker" si la respuesta fue INSEGURA.
 *   hackFallo   Línea que escribe el "hacker" si la respuesta fue SEGURA (su intento falló).
 *   consejo     Consejo que se muestra al final si la persona se equivocó en esta pregunta.
 *
 * REGLAS DEL CONTENIDO
 *   - Nada de marcas, personas ni dominios reales. Para direcciones inventadas usa ".example".
 *   - No escribas "http://" ni "https://": se escribe el dominio solo (banco-sur.example/pago).
 *   - Las preguntas aparecen DESPUÉS del hackeo del formulario de inscripción, ya como juego: aquí sí se puede
 *     hablar de virus, hackeos o ataques. Eso sí: cada respuesta debe tener una lección clara.
 *   - Se puede usar {canal} dentro de "consejo": se cambia por el canal de reporte de config.js.
 *
 * Los textos finales (mensajes de "evitado" y "caíste"), el nombre del juego y la dificultad
 * no están aquí: están en contenido.js y config.js.
 *
 * Se carga como script clásico (window.RN_PREGUNTAS) y como módulo CommonJS en las pruebas.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.RN_PREGUNTAS = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const preguntas = [
  {
    id: 'correo-factura',
    categoria: 'Correo electrónico',
    icono: '📧',
    titulo: 'Correo con factura urgente',
    detalles: [
      { k: 'De', v: 'Facturación <cartera@pr0veedor-pagos.example>' },
      { k: 'Asunto', v: 'URGENTE: factura vencida, evite la suspensión' },
    ],
    cuerpo: [
      'Estimado usuario: su factura No. 0045 aparece VENCIDA.',
      'Abra el adjunto y realice el pago en las próximas 2 horas o su servicio será suspendido.',
      'Departamento de Cartera',
    ],
    adjunto: 'Factura_0045.pdf.exe',
    pregunta: '¿Qué haces?',
    opciones: [
      {
        id: 'abrir', texto: 'Abrir el adjunto para ver cuánto debo', riesgo: true,
        leccion: 'Desconfía de la urgencia y de los adjuntos que no esperabas. Un archivo "Factura.pdf.exe" es un programa disfrazado de PDF: el nombre que ves no es el tipo real.',
      },
      {
        id: 'reportar', texto: 'Reportarlo como phishing', riesgo: false,
        leccion: 'Reportar el correo protege también a tus compañeros: si le llegó a uno, le llegó a muchos.',
      },
      {
        id: 'borrar', texto: 'Borrarlo sin abrir nada', riesgo: false,
        leccion: 'No abrir ni responder fue lo correcto. La próxima vez, además, repórtalo para que bloqueen al remitente.',
      },
    ],
    hackExito: 'Factura_0045.pdf.exe ejecutado → registrador de teclas instalado',
    hackFallo: 'Correo con adjunto malicioso → BLOQUEADO por el usuario',
    consejo: 'Antes de abrir un adjunto, mira el remitente real y la extensión del archivo. Si no lo esperabas, no lo abras.',
  },
  {
    id: 'usb-parqueadero',
    categoria: 'Dispositivos',
    icono: '💾',
    titulo: 'Memoria USB encontrada',
    detalles: [
      { k: 'Objeto', v: 'Memoria USB sin dueño' },
      { k: 'Etiqueta', v: 'NÓMINA 2027 — CONFIDENCIAL' },
    ],
    cuerpo: [
      'Está tirada junto a tu carro, con una etiqueta que despierta curiosidad.',
      'Tu computador está a un par de pasos, con un puerto USB libre.',
    ],
    pregunta: '¿Qué haces con la memoria?',
    opciones: [
      {
        id: 'conectar', texto: 'Conectarla a ver de quién es', riesgo: true,
        leccion: 'Una USB desconocida es un cebo clásico: basta conectarla para que ejecute un programa malicioso. La curiosidad es la carnada.',
      },
      {
        id: 'entregar', texto: 'Entregarla al área de seguridad de TI', riesgo: false,
        leccion: 'Entregarla sin conectarla es lo ideal: el equipo de seguridad puede revisarla en un entorno aislado.',
      },
      {
        id: 'dejar', texto: 'Dejarla donde estaba', riesgo: false,
        leccion: 'No conectarla fue lo correcto. Mejor aún: entregarla a seguridad para que nadie más la conecte.',
      },
    ],
    hackExito: 'USB «NÓMINA 2027» autoejecutada → acceso remoto abierto',
    hackFallo: 'USB cebo → no fue conectada, sin efecto',
    consejo: 'No conectes memorias USB que no sean tuyas. Entrégalas al área de seguridad.',
  },
  {
    id: 'soporte-clave',
    categoria: 'Llamadas',
    icono: '📞',
    titulo: 'Falso soporte técnico pide tu clave',
    detalles: [
      { k: 'Número', v: 'Desconocido' },
      { k: 'Dice ser', v: 'Carlos, de Soporte TI' },
    ],
    cuerpo: [
      '«Hola, soy Carlos, de soporte técnico. Detectamos actividad rara en tu cuenta y la vamos a bloquear.»',
      '«Para evitarlo necesito que me digas tu contraseña y el código que te va a llegar al celular. Es rápido, estoy esperando.»',
    ],
    pregunta: '¿Qué respondes?',
    opciones: [
      {
        id: 'todo', texto: 'Darle la contraseña y el código', riesgo: true,
        leccion: 'Soporte técnico real NUNCA te pide tu contraseña ni los códigos de verificación. Quien los pide quiere entrar a tu cuenta.',
      },
      {
        id: 'mitad', texto: 'Darle solo la contraseña, sin el código', riesgo: true,
        leccion: 'Con solo la contraseña ya puede probarla en otros servicios, y la presión continúa. La clave no se comparte con nadie, ni a medias.',
      },
      {
        id: 'colgar', texto: 'Colgar y llamar al número oficial de TI', riesgo: false,
        leccion: 'Colgar y verificar por un canal oficial que TÚ buscas es la defensa perfecta contra la ingeniería social.',
      },
    ],
    hackExito: 'Contraseña y código de verificación recibidos → sesión robada',
    hackFallo: 'Llamada de falso soporte → colgada, sin credenciales',
    consejo: 'Nadie de TI te va a pedir tu contraseña ni los códigos que llegan a tu celular. Cuelga y llama tú al canal oficial.',
  },
  {
    id: 'wifi-gratis',
    categoria: 'Redes WiFi',
    icono: '📶',
    titulo: 'WiFi gratis sin clave',
    detalles: [
      { k: 'Lugar', v: 'Cafetería del centro' },
      { k: 'Red', v: 'Cafe_WiFi_GRATIS (abierta)' },
    ],
    cuerpo: [
      'Necesitas revisar el correo de trabajo ahora mismo.',
      'Hay una red abierta con muy buena señal y otra segura, «Cafe_Clientes», que pide una clave que no tienes. Tu plan de datos funciona bien.',
    ],
    pregunta: '¿Cómo te conectas?',
    opciones: [
      {
        id: 'abierta', texto: 'Conectarme a la red gratis y abrir el correo', riesgo: true,
        leccion: 'En una red abierta cualquiera puede espiar lo que envías, o la red misma puede ser una trampa con un nombre atractivo.',
      },
      {
        id: 'datos', texto: 'Usar los datos del celular o la VPN', riesgo: false,
        leccion: 'Tus datos móviles o la VPN corporativa cifran tu tráfico: es la forma segura de trabajar fuera de la oficina.',
      },
      {
        id: 'esperar', texto: 'Esperar a llegar a la oficina', riesgo: false,
        leccion: 'Esperar fue prudente. Si es urgente, usa tus datos móviles o la VPN antes que una red abierta.',
      },
    ],
    hackExito: 'Red abierta falsa → tráfico interceptado, sesión del correo capturada',
    hackFallo: 'Red abierta trampa → el usuario no se conectó',
    consejo: 'Evita las redes WiFi abiertas para temas de trabajo: usa tus datos móviles o la VPN.',
  },
  {
    id: 'qr-ascensor',
    categoria: 'Códigos QR',
    icono: '📲',
    titulo: 'QR de un premio en el ascensor',
    detalles: [
      { k: 'Cartel', v: '«GANA UN BONO DE $200.000»' },
      { k: 'Instrucción', v: 'Escanea el QR y llena tus datos' },
    ],
    cuerpo: [
      'Es un papel pegado a las carreras, sobre otro cartel, sin ninguna entidad que lo firme.',
      'Dice que solo hay 20 bonos y que se acaban hoy.',
    ],
    pregunta: '¿Qué haces?',
    opciones: [
      {
        id: 'llenar', texto: 'Escanearlo y llenar el formulario', riesgo: true,
        leccion: 'Los QR falsos (quishing) llevan a páginas que roban datos. Un premio con afán y sin firma casi siempre es una trampa.',
      },
      {
        id: 'mirar', texto: 'Escanearlo solo para ver a dónde lleva', riesgo: true,
        leccion: 'Incluso solo abrir el enlace puede ser peligroso. Antes de escanear, fíjate quién lo puso; y si dudas, no lo hagas.',
      },
      {
        id: 'avisar', texto: 'Ignorarlo y avisar a seguridad', riesgo: false,
        leccion: 'Avisar permite que retiren el cartel antes de que otros caigan. Eso es cuidar a toda la organización.',
      },
    ],
    hackExito: 'QR falso → sitio clonado, datos personales entregados',
    hackFallo: 'QR trampa → no fue escaneado',
    consejo: 'Antes de escanear un QR, fíjate quién lo puso y si está pegado sobre otro. Ante la duda, no lo escanees.',
  },
  {
    id: 'jefe-urgente',
    categoria: 'Mensajería',
    icono: '💬',
    titulo: 'Mensaje del "director" pidiendo tarjetas de regalo',
    detalles: [
      { k: 'De', v: '«Director General» (número nuevo)' },
      { k: 'Tono', v: 'Urgente y confidencial' },
    ],
    cuerpo: [
      '«Hola, soy el director, cambié de número. Estoy en una reunión y no puedo hablar.»',
      '«Necesito que compres 5 tarjetas de regalo de $100.000 ya mismo y me envíes los códigos. Es confidencial, luego te lo reembolso.»',
    ],
    pregunta: '¿Qué haces?',
    opciones: [
      {
        id: 'comprar', texto: 'Comprarlas y enviarle los códigos', riesgo: true,
        leccion: 'Es el "fraude del falso jefe": suplantan a una autoridad, piden urgencia y secreto. Ninguna autoridad real te pide dinero por un chat.',
      },
      {
        id: 'llamar', texto: 'Llamarlo a su número de siempre', riesgo: false,
        leccion: 'Confirmar por un canal que ya conoces desarma el engaño en segundos. Si no contesta, no se paga.',
      },
      {
        id: 'ignorar', texto: 'Ignorar el mensaje y reportarlo', riesgo: false,
        leccion: 'Ignorarlo y reportarlo ayuda a avisar a quienes también recibieron el mensaje.',
      },
    ],
    hackExito: 'Suplantación del director → compra fraudulenta de tarjetas pagada',
    hackFallo: 'Falso jefe → verificado o ignorado, sin pérdida',
    consejo: 'Si un "jefe" pide dinero o códigos por chat, verifica llamando a su número de siempre.',
  },

  {
    id: 'clave-nueva',
    categoria: 'Contraseñas',
    icono: '🔑',
    titulo: 'Crear la clave de un sistema nuevo',
    detalles: [
      { k: 'Situación', v: 'Te piden crear una contraseña para un sistema nuevo' },
      { k: 'Requisito', v: 'Mínimo 8 caracteres' },
    ],
    cuerpo: [
      'Tienes prisa y el formulario no te deja continuar hasta que escribas una clave.',
      'Recuerdas la que usas en tu correo, en tus redes y en casi todo lo demás.',
    ],
    pregunta: '¿Qué clave pones?',
    opciones: [
      {
        id: 'repetir', texto: 'La de siempre, así no se me olvida', riesgo: true,
        leccion: 'Si una sola página filtra tu clave, el atacante la prueba en tu correo, tu banco y tu trabajo. Cada servicio necesita su propia clave.',
      },
      {
        id: 'numero', texto: 'La de siempre, pero agregándole un número al final', riesgo: true,
        leccion: 'Cambiar un número no sirve: los atacantes prueban justamente esas variaciones. Una clave nueva debe ser distinta de verdad.',
      },
      {
        id: 'frase', texto: 'Una frase larga y única, guardada en un gestor de claves', riesgo: false,
        leccion: 'Largas, únicas y guardadas en un gestor: así no tienes que memorizarlas y ninguna filtración arrastra a las demás.',
      },
    ],
    hackExito: 'Clave reutilizada → probada en el correo y en la VPN, acceso concedido',
    hackFallo: 'Clave única y larga → intentos de acceso rechazados',
    consejo: 'Una clave distinta y larga para cada servicio, guardada en un gestor de claves. Y activa el doble factor donde puedas.',
  },
  {
    id: 'pantalla-abierta',
    categoria: 'Puesto de trabajo',
    icono: '💻',
    titulo: 'Te levantas un momento del puesto',
    detalles: [
      { k: 'Lugar', v: 'Oficina con visitantes y contratistas' },
      { k: 'Tu pantalla', v: 'Correo y documentos abiertos' },
    ],
    cuerpo: [
      'Te llaman a la sala de reuniones y vuelves en unos minutos.',
      'Tu computador está encendido y sin bloquear, con sesión iniciada.',
    ],
    pregunta: '¿Qué haces antes de irte?',
    opciones: [
      {
        id: 'dejar', texto: 'Nada, son solo unos minutos', riesgo: true,
        leccion: 'Un minuto basta para leer, copiar o enviar un correo en tu nombre. Quien pasa y ve una sesión abierta tiene todo tu acceso.',
      },
      {
        id: 'bloquear', texto: 'Bloquear la pantalla (Windows + L)', riesgo: false,
        leccion: 'Bloquear la pantalla toma un segundo y cierra la puerta. Hazlo cada vez que te levantes, aunque sea un instante.',
      },
      {
        id: 'vigilar', texto: 'Pedirle a un compañero que le eche un ojo', riesgo: true,
        leccion: 'Vigilar no sustituye a bloquear: tu compañero también se distrae. Una pantalla bloqueada protege sin depender de nadie.',
      },
    ],
    hackExito: 'Sesión abierta sin vigilancia → correo leído y archivos copiados',
    hackFallo: 'Equipo bloqueado → sin acceso para el curioso',
    consejo: 'Bloquea la pantalla (Windows + L) cada vez que te levantes, aunque sea un minuto.',
  },
  {
    id: 'actualizar-navegador',
    categoria: 'Navegación',
    icono: '🌐',
    titulo: 'Aviso de actualización en una página web',
    detalles: [
      { k: 'Dónde', v: 'Una ventana emergente dentro de una página' },
      { k: 'Mensaje', v: '«Tu navegador está desactualizado y en peligro»' },
    ],
    cuerpo: [
      'Mientras lees una noticia aparece un aviso grande, con alarma, que te pide descargar un instalador ahora mismo.',
      'El botón dice «Actualizar ya» y el archivo se llama Actualizar_navegador.exe.',
    ],
    pregunta: '¿Qué haces?',
    opciones: [
      {
        id: 'descargar', texto: 'Descargarlo y ejecutarlo para estar protegido', riesgo: true,
        leccion: 'Los falsos avisos de actualización son una vía clásica para instalar programas maliciosos. Un sitio web no actualiza tu navegador.',
      },
      {
        id: 'cerrar', texto: 'Cerrar la página y revisar las actualizaciones desde el propio navegador', riesgo: false,
        leccion: 'Las actualizaciones reales se hacen desde el propio programa o por tu área de TI, nunca desde un aviso en una página.',
      },
      {
        id: 'ti', texto: 'Cerrar la página y avisar al área de TI', riesgo: false,
        leccion: 'Avisar a TI les permite bloquear esa página para que nadie más caiga.',
      },
    ],
    hackExito: 'Falso instalador ejecutado → programa espía instalado en el equipo',
    hackFallo: 'Aviso falso de actualización → ignorado, sin descarga',
    consejo: 'Los avisos de actualización dentro de una página web son falsos casi siempre. Actualiza desde el propio programa o pide ayuda a TI.',
  },
  {
    id: 'sms-banco',
    categoria: 'Mensajes de texto',
    icono: '📱',
    titulo: 'SMS del banco: «tu cuenta fue bloqueada»',
    detalles: [
      { k: 'De', v: 'Banco Sur (número desconocido)' },
      { k: 'Enlace', v: 'banco-sur-seguro.example/desbloqueo' },
    ],
    cuerpo: [
      '«Banco Sur: detectamos un acceso sospechoso y bloqueamos tu cuenta. Desbloquéala en los próximos 30 minutos con tu usuario y clave.»',
      'El mensaje llegó mientras estabas en una reunión y suena muy urgente.',
    ],
    pregunta: '¿Qué haces?',
    opciones: [
      {
        id: 'enlace', texto: 'Tocar el enlace y poner mis datos para desbloquearla', riesgo: true,
        leccion: 'Es "smishing": un SMS con un enlace falso que imita a tu banco para robar tus datos. La urgencia es la carnada.',
      },
      {
        id: 'llamar', texto: 'Llamar al número que está en mi tarjeta', riesgo: false,
        leccion: 'Llamar tú al número oficial, que ya tienes, confirma en un minuto si es verdad y no depende del enlace del mensaje.',
      },
      {
        id: 'borrar', texto: 'Borrar el mensaje y reportarlo como spam', riesgo: false,
        leccion: 'Borrar y reportar el SMS protege a otros usuarios. Si tienes dudas de tu cuenta, entra por la app oficial, no por el enlace.',
      },
    ],
    hackExito: 'SMS falso → página clonada del banco, usuario y clave capturados',
    hackFallo: 'SMS de suplantación → ignorado, sin datos entregados',
    consejo: 'Un banco no te pide la clave por un enlace en un mensaje. Entra por la app oficial o llama al número de tu tarjeta.',
  },
  ];

  /** Consejos que no dependen de una pregunta; el final muestra hasta 3 entre estos y los de arriba. */
  const consejosGenerales = [
  { id: 'c-g1', texto: 'Si algo te genera urgencia o miedo, haz una pausa: es la herramienta favorita del atacante.' },
  { id: 'c-g2', texto: 'Usa contraseñas largas (una frase con palabras, números y símbolos) y activa el doble factor.' },
  { id: 'c-g3', texto: 'Ante la duda, repórtalo a {canal}. Reportar nunca es quedar mal.' },
  { id: 'c-g4', texto: 'Mantén tu equipo actualizado y bloquea la pantalla cada vez que te levantes.' },
  ];

  return Object.freeze({ preguntas: preguntas, consejosGenerales: consejosGenerales });
});
