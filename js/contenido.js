/**
 * Todo el texto y los datos de contenido del juego (español).
 * Las PREGUNTAS no están aquí: se editan en js/preguntas.js (con instrucciones y validador).
 * Este archivo guarda lo demás: el "hacker", los minijuegos y los mensajes finales. Reglas
 * (las verifica tests/unit/contenido_test.mjs):
 *  - no usar marcas, personas ni dominios reales: los dominios son inventados;
 *  - "{canal}" se reemplaza por RN_CONFIG.canalReporte.
 * Se carga como script clásico (window.RN_CONTENIDO) y como módulo CommonJS en las pruebas.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.RN_CONTENIDO = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // Las preguntas viven en su propio archivo (js/preguntas.js) para poder editarlas sin tocar nada más.
  const P = typeof module === 'object' && module.exports ? require('./preguntas.js') : self.RN_PREGUNTAS;
  if (!P) throw new Error('Falta cargar js/preguntas.js antes de js/contenido.js');
  const escenarios = P.preguntas;

  const hacker = {
    alias: 'N0_ONE',
    titulo: 'HACKEO INICIADO',
    /**
     * Frase del atacante al aparecer la calavera. Según si la respuesta fue insegura y cuál ataque es
     * (0, 1, 2…; si hay más ataques que frases se repite la última).
     */
    saludos: {
      riesgo: [
        'Gracias por abrirme la puerta. Ahora estoy dentro.',
        '¿Otra vez? Qué amable. Entré justo por donde lo dejaste abierto.',
        'Ya es costumbre: todo lo tuyo es mío.',
      ],
      seguro: [
        'Probé esa puerta y la cerraste... pero aún no me rindo.',
        'Muy bien, esquivaste otra. Sigo aquí, buscando la próxima.',
        'Eres difícil de engañar. Eso me gusta... y me enfurece.',
      ],
    },
    /** Líneas de arranque tras el "apagado" (estilo BIOS). */
    arranque: [
      '> REINICIO FORZADO DEL SISTEMA',
      '> memoria ........ 65536K OK',
      '> kernel ......... [!] ALTERADO',
      '> /usuario ....... acceso root',
      '> módulo: intruso.sys',
      '> firma ......... [!] NO VÁLIDA',
      '> antivirus ..... [!] DESACTIVADO',
      '> cortafuegos ... [!] FALLO',
      '> disco ......... 3 sectores DAÑADOS',
      '> cámara y micrófono: acceso',
      '> enlace 203.0.113.7 ...... [OK]',
      '> copiando contraseñas ... en curso',
      '> tomando el CONTROL ..... 100%',
    ],
    /** El primer hackeo es el del propio formulario de inscripción (antes de que existan las preguntas). */
    registro: {
      etiqueta: 'REGISTRO COMPROMETIDO',
      exito: 'Formulario de inscripción falso → nombre y área entregados al atacante',
      saludo: 'Gracias por registrarte. Ya tengo tu nombre, tu área... y ahora tengo tu sistema.',
    },
    /** Consigna de la primera pregunta del juego, ya con el sistema tomado. */
    consigna: 'El atacante ya está dentro. Contesta: lo que decidas cambia cuántas defensas necesitarás para frenarlo.',
    /** Aviso que aparece cuando el formulario se congela (aquí el disfraz ya se rompió). */
    falla: {
      titulo: 'La página no responde',
      lineas: [
        'Esperando respuesta del servidor',
        'Error 0xC0000005 · violación de acceso',
        'Memoria corrupta · sesión comprometida',
      ],
    },
    /** Plantillas de "código ejecutándose" ({hex}, {ip}, {n} se rellenan al azar). Es decorado: no ejecuta nada. */
    codigo: [
      '> inyectando proceso 0x{hex} ........ OK',
      '> ssh root@{ip} -p 22 --silencioso',
      '> desactivando antivirus ............ [OK]',
      '> copiando /usuario/documentos ({n} archivos)',
      '> exfiltrando bloque 0x{hex}{hex}',
      '[!] ACCESO NO AUTORIZADO desde {ip}',
      '0x{hex}  4e 6f 20 74 65 20 66 c3 ad 65 73  |No te fies|',
      '> escalando privilegios ............. root',
      '> borrando registros de auditoría ... [OK]',
      '> clave capturada: ****{n}',
      '[ OK ] puerta trasera abierta en {ip}',
      '> cifrando unidad C: ... {n} archivos',
      'while (1) robar(0x{hex}), ocultar();',
      '> deshabilitando cortafuegos ........ [FALLÓ] [OK]',
      '> leyendo historial del navegador ... [OK]',
      '> subiendo fotos y archivos .......... {n} KB',
      '[!] ACCESO NO AUTORIZADO: cámara web',
      '0x{hex}  3c 33 20 74 75 73 20 64 61 74 6f 73  |<3 tus datos|',
      '> keylogger instalado en pid {n} ..... [OK]',
      '> suplantando sesión de correo ...... [OK]',
      '[ OK ] persistencia asegurada en {ip}',
      '> enviando credenciales a {ip} [OK]',
      'for (;;) copiar(0x{hex}), borrar_huellas();',
      '[!] ACCESO ROOT: nadie puede detenerme',
    ],
    cierre: '> DETÉN LA INTRUSIÓN ANTES DE QUE TERMINE LA DESCARGA',
    /** Pantalla "sistema restablecido" entre un ataque y la siguiente pregunta. */
    restablecer: [
      '> amenaza neutralizada',
      '> restaurando sesión...',
      '> sistema restablecido. Continuemos con la encuesta... por ahora.',
    ],
  };

  const minijuegos = {
    /** Cada juego muestra 3 correos y hay que tocar el falso. */
    phishing: [
      [
        { de: 'Cartera <cartera@banco-sur.example>', asunto: 'Su extracto de septiembre ya está disponible', extracto: 'Ingrese a su banca virtual desde la app oficial para consultarlo.', falso: false },
        { de: 'Seguridad <alerta@banco-sur-verifica.xyz>', asunto: '¡ACTUALICE SUS DATOS YA o perderá la cuenta!', extracto: 'Haga clic aquí en las próximas 2 horas: http://banco-sur-verifica.xyz/login', falso: true, pista: 'Dominio distinto al del banco, amenaza y urgencia.' },
        { de: 'Gestión Humana <talento@entidad.example>', asunto: 'Calendario de capacitaciones 2027', extracto: 'Adjuntamos el cronograma. Cualquier duda, responde a este correo.', falso: false },
      ],
      [
        { de: 'Mesa de Ayuda <soporte@entidad.example>', asunto: 'Tu solicitud #4521 fue resuelta', extracto: 'Si el problema persiste, responde este mensaje y reabrimos el caso.', falso: false },
        { de: 'Admin <admin@mail-soporte.xyz>', asunto: 'Tu buzón está LLENO: amplía tu cuota', extracto: 'Inicia sesión con tu usuario y contraseña para evitar perder tus correos.', falso: true, pista: 'Piden tu contraseña por correo y el remitente no es de tu entidad.' },
        { de: 'Comunicaciones <noticias@entidad.example>', asunto: 'Boletín de la semana', extracto: 'Lee las novedades en la intranet, sin descargar nada.', falso: false },
      ],
      [
        { de: 'Envíos Rápido <entrega@envios-rapido.top>', asunto: 'No pudimos entregar tu paquete', extracto: 'Paga $3.000 de reenvío aquí: url-corta.xyz/3xYz9 o será devuelto.', falso: true, pista: 'Enlace acortado, pago urgente y un paquete que no esperabas.' },
        { de: 'Dirección <direccion@entidad.example>', asunto: 'Reunión del comité, lunes 8:00 a. m.', extracto: 'Se adjunta el orden del día en la intranet.', falso: false },
        { de: 'Cartera <cartera@entidad.example>', asunto: 'Desprendible de pago disponible', extracto: 'Consúltalo ingresando por la intranet, como siempre.', falso: false },
      ],
      [
        { de: 'Premios <ganador@premios-hoy.click>', asunto: '¡Ganaste un celular de última generación!', extracto: 'Reclama tu premio dando tus datos y un pago de $9.900 de envío.', falso: true, pista: 'Un premio de un sorteo en el que no participaste.' },
        { de: 'Sistemas <sistemas@entidad.example>', asunto: 'Mantenimiento programado el sábado', extracto: 'El correo estará intermitente entre 6 y 8 p. m. No requiere acción.', falso: false },
        { de: 'Bienestar <bienestar@entidad.example>', asunto: 'Jornada de salud: inscríbete', extracto: 'Inscripciones en la cartelera y por la intranet.', falso: false },
      ],
      [
        { de: 'Gerencia <gerencia@entidad.example>', asunto: 'Resultados del trimestre', extracto: 'El informe completo está en la carpeta compartida de la entidad.', falso: false },
        { de: 'Gerente General <gerente.general@entidad-gov.example>', asunto: 'Necesito tu clave ahora mismo', extracto: 'Estoy bloqueado fuera del sistema. Respóndeme con tu usuario y contraseña. No llames.', falso: true, pista: 'Pide tu clave, dice "no llames" y el dominio tiene un guion de más.' },
        { de: 'Mesa de Ayuda <soporte@entidad.example>', asunto: 'Recordatorio: cambia tu contraseña cada 90 días', extracto: 'Hazlo desde el portal oficial de la intranet.', falso: false },
      ],
    ],
    /** Archivos de la cuarentena: se sortean 5 limpios y 4 sospechosos. */
    archivos: {
      limpios: ['Informe_mensual.xlsx', 'Acta_reunion.docx', 'Comite_agenda.pptx', 'Foto_equipo.jpg', 'Manual_usuario.pdf', 'Inventario.csv', 'Notas.txt', 'Presupuesto.xlsx', 'Logo_entidad.png'],
      infectados: ['Factura_0045.pdf.exe', 'Hoja_pagos.xlsm', 'Actualizar_navegador.scr', 'Fotos_fiesta.jpg.exe', 'Instalar_gratis.bat', 'Curriculum.docm', 'Premio_ganado.js', 'Resumen.pptm'],
    },
    /** Piezas para forjar la contraseña. Las "trampa" son datos predecibles. */
    clave: {
      palabras: ['Luna', 'Tigre', 'Cafe', 'Rio', 'Nube', 'Piedra', 'Faro', 'Trueno', 'Mango', 'Cobre'],
      numeros: ['47', '83', '905', '61'],
      simbolos: ['!', '#', '$', '?', '%'],
      trampas: ['1234', 'qwerty', 'Clave', 'abc', '2027', 'admin'],
    },
  };

  const mensajes = {
    /** La verdadera trampa de la actividad: el propio QR y el formulario de inscripción. Se muestra siempre al final. */
    senuelo: {
      titulo: 'LA TRAMPA ERA EL FORMULARIO',
      items: [
        'Un QR pegado en un afiche, un evento atractivo y un formulario que pide tus datos: así empiezan muchos engaños.',
        'Antes de registrarte, confirma con el área que organiza (por el canal oficial) que el evento y el formulario son reales.',
        'Un formulario que parece inofensivo puede ser la puerta de entrada: fíjate en quién lo publica y a dónde te lleva.',
      ],
    },
    evitado: {
      perfecto: {
        titulo: '¡INTRUSIÓN DETENIDA!',
        subtitulo: 'Ataque dirigido bloqueado',
        cuerpo: 'Tus decisiones ya habían cerrado casi todas las puertas y, cuando el atacante insistió, lo frenaste a tiempo. Esto es lo que hace un usuario alerta: duda, verifica y reporta.',
        cierre: 'Si algo se ve raro, repórtalo a {canal}. Entre más rápido se avisa, menos daño hace.',
      },
      normal: {
        titulo: '¡INTRUSIÓN DETENIDA!',
        subtitulo: 'Lo corregiste a tiempo',
        cuerpo: 'Tuviste un resbalón, pero detectaste el ataque y lo frenaste. En la vida real también pasa: lo que importa es reconocer la señal rápido y avisar sin miedo ni vergüenza.',
        cierre: 'Ante cualquier duda, repórtalo a {canal}. Reportar a tiempo es lo que más limita el daño.',
      },
      dificil: {
        titulo: '¡INTRUSIÓN DETENIDA!',
        subtitulo: 'Por los pelos',
        cuerpo: 'El atacante entró por varias puertas y aun así lo detuviste. Tuviste suerte: en la vida real no siempre hay segunda oportunidad, por eso conviene cerrar las puertas ANTES de que lleguen a los minijuegos.',
        cierre: 'Repasa abajo qué decisiones abrieron puertas y, ante la duda, consulta con {canal}.',
      },
    },
    caida: {
      perfecto: {
        titulo: 'HAS SIDO HACKEADO',
        subtitulo: 'Esto fue una simulación',
        cuerpo: 'Tus decisiones fueron buenas, pero el ataque fue más rápido esta vez. Los atacantes insisten y a veces ganan: por eso importan las capas de defensa: contraseñas largas, doble factor y reportar rápido.',
        cierre: 'Nada de esto fue real. Si te pasara de verdad, avisa de inmediato a {canal}.',
      },
      normal: {
        titulo: 'HAS SIDO HACKEADO',
        subtitulo: 'Esto fue una simulación',
        cuerpo: 'Tranquilo: nada real se perdió. Pero así de rápido ocurre un ataque de verdad: un clic, un archivo, una clave compartida. Lo importante es lo que haces después de caer.',
        cierre: 'Si te pasa de verdad, avisa de inmediato a {canal}. Reportar sin miedo ni vergüenza es lo que más ayuda.',
      },
      dificil: {
        titulo: 'HAS SIDO HACKEADO',
        subtitulo: 'Esto fue una simulación',
        cuerpo: 'Varias puertas abiertas y poco tiempo: justo lo que busca un atacante. Nada real se perdió, pero míralo como un ensayo: cada decisión insegura le suma terreno al atacante.',
        cierre: 'Repasa abajo qué hacer distinto. Si te pasa de verdad, avisa de inmediato a {canal}.',
      },
    },
  };

  /** Consejos finales. "tema" = id de la pregunta o "general". Se muestran hasta 3. Salen de js/preguntas.js. */
  const consejos = escenarios
    .map(function (e) { return { id: 'c-' + e.id, tema: e.id, texto: e.consejo }; })
    .concat(P.consejosGenerales.map(function (c) { return { id: c.id, tema: 'general', texto: c.texto }; }));

  return Object.freeze({ escenarios: escenarios, hacker: hacker, minijuegos: minijuegos, mensajes: mensajes, consejos: consejos });
});
