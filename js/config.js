/**
 * Valores ajustables del juego (balance y textos de la organización).
 * Edita este archivo para cambiar la dificultad o el canal de reporte sin tocar la lógica.
 * Se carga como script clásico (window.RN_CONFIG) y también como módulo CommonJS en las pruebas.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.RN_CONFIG = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  return Object.freeze({
    /** Nombre real del juego: se revela al final. */
    titulo: 'BIENVENIDO A LA RED',
    subtitulo: 'Semana de la Ciberseguridad',
    /** Opcional: nombre de la organización; aparece en el pie de la pantalla de inicio. */
    organizacion: '',
    /** A quién reportar algo sospechoso; se inserta en los mensajes finales. */
    canalReporte: 'el área de Seguridad de la Información',

    /**
     * Lo que ve el jugador al entrar: un formulario normal y colorido. El hackeo es la sorpresa,
     * pero el aviso de que es un juego con sonidos y efectos intensos debe seguir visible.
     */
    formulario: {
      titulo: 'Registro de Fiesta de Fin de Año UNP',
      subtitulo: 'Completa tu registro: son pocas preguntas',
      emojis: '🎉 🎄 🥳',
      invitacion: 'Responde con sinceridad estas preguntas rápidas para terminar tu registro a la fiesta de fin de año.',
      aviso: 'Juego educativo de la Semana de la Ciberseguridad. Incluye sonidos y efectos intensos. No se instala nada ni se guarda ningún dato tuyo.',
    },

    /** Textos del afiche con el QR (tools/make-qr.mjs): el gancho para que la gente escanee. */
    afiche: {
      gancho: '¡No te quedes sin tu lugar!',
      llamada: 'ESCANEA EL QR Y REGÍSTRATE',
      pasos: ['Abre la cámara de tu celular', 'Apúntala al código y toca el enlace', 'Responde las preguntas y listo'],
    },

    /** Preguntas (y por tanto ataques) por partida; el banco tiene más y rota. */
    escenariosPorPartida: 3,

    minijuegos: {
      /** Rondas de minijuego que hay que ganar en un ataque cuando la respuesta fue SEGURA. */
      rondasBase: 1,
      /** Ídem cuando la respuesta fue INSEGURA (el atacante entró: hay que sacarlo en dos rondas). */
      rondasSiRiesgo: 2,
      /** Defensas (vidas) de toda la partida. Cada ronda perdida cuesta una; sin defensas, caes. */
      vidasBase: 3,
      /** Tiempo base por ronda; cada minijuego lo multiplica por su propio factor. */
      tiempoBaseSeg: 14,
      /** Fracción de tiempo que se pierde cuando la respuesta fue insegura. */
      reduccionTiempoSiRiesgo: 0.15,
      tiempoMinimoSeg: 8,
      /** Dificultad 0..1 de los minijuegos: base + porAtaque * número de ataque + siRiesgo. */
      dificultadBase: 0.25,
      dificultadPorAtaque: 0.1,
      dificultadSiRiesgo: 0.25,
      /** Cuánto "sube" la barra de intrusión cuando se pierde una ronda. */
      penalizacionIntrusionPct: 8,
      /**
       * Llave de cifrado (barra con zona verde). Se juzga lo que el jugador VIO, no donde ya está el marcador:
       * `latenciaSeg` compensa el retraso entre ver y tocar, `margen` es una holgura (fracción de la barra).
       */
      sincronia: { aciertos: 3, periodoFacilSeg: 2.6, periodoDificilSeg: 1.7, latenciaSeg: 0.07, margen: 0.025, esperaTrasAciertoMs: 450 },
      /** Cortafuegos: virus que caen (rojos, se tocan) mezclados con archivos seguros (verdes, se dejan pasar). */
      cortafuegos: { objetivo: 7, brechasMax: 3, erroresMax: 2, probSeguro: 0.3, caidaFacilMs: 3600, caidaDificilMs: 2600, intervaloFacilMs: 1150, intervaloDificilMs: 850 },
    },

    puntos: {
      decisionSegura: 100,
      minijuego: 150,
      /** Bono máximo por sobrar tiempo en una ronda ganada. */
      bonoTiempoMax: 50,
      porVidaRestante: 100,
      /** Bono por no haber tomado ninguna decisión insegura. */
      bonoSinExposicion: 100,
    },

    /** Rangos por puntaje (orden ascendente por "desde"). */
    rangos: [
      { desde: 0, nombre: 'Presa fácil' },
      { desde: 450, nombre: 'Usuario curioso' },
      { desde: 800, nombre: 'Usuario alerta' },
      { desde: 1100, nombre: 'Cazador de amenazas' },
    ],

    /** Sonido (todo sintetizado). Cada interruptor se puede apagar sin tocar el código. */
    audio: {
      /** Volumen general 0..1 (0,2 = moderado; el jugador además tiene el botón "Sonido"). */
      volumenMaestro: 0.2,
      /** Risa malvada al aparecer la calavera de cada ataque (larga la 1.ª vez, media después). */
      risaAlHackeo: true,
      /** Risa malvada larga en la pantalla "Has sido hackeado". */
      risaAlCaer: true,
      /** Risita corta cuando se cae una defensa (se pierde una ronda). */
      risitaAlFallarRonda: true,
      /** Golpecitos de teclado al aparecer cada línea del terminal. */
      tecleo: true,
      /** Tic-tac cuando queda el último cuarto del tiempo de la ronda. */
      tictac: true,
    },

    /**
     * Secuencia de "reinicio" entre la respuesta y la calavera (ms): congelado → apagado tipo monitor
     * → arranque con texto → código ejecutándose. El primer ataque es el completo; los siguientes, el corto.
     */
    reinicio: {
      /** ≈ 12,6 s (+ el "Enviando…"): se tiene que NOTAR que algo grave está pasando. */
      completo: { congelado: 2200, colapso: 1000, negro: 600, boot: 4200, codigo: 4600 },
      /** ≈ 7,6 s en el 2.º y 3.er ataque. */
      corto: { congelado: 1400, colapso: 700, negro: 350, boot: 2400, codigo: 2800 },
      /** Con "efectos reducidos" todo se acorta y no hay sacudidas. */
      reducido: { congelado: 0, colapso: 0, negro: 0, boot: 700, codigo: 700 },
      /** Cuánto tarda en aparecer el botón "Saltar" del reinicio (nadie queda atrapado mirándolo). */
      saltarTrasMs: 4500,
    },

    /** Tiempos de pantallas (ms). */
    tiempos: {
      /** Cuánto dura el "Enviando…" inocente después de contestar. */
      enviandoMs: 900,
      /** Pausa tras ver la calavera antes de empezar el registro del atacante. */
      hackEntradaMs: 800,
      hackLineaMs: 420,
      presentacionRondaMs: 1900,
      bannerRondaMs: 1100,
      /** Pantalla "sistema restablecido" entre un ataque y la siguiente pregunta. */
      restablecerMs: 1500,
    },
  });
});
