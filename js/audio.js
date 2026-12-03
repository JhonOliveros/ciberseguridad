/**
 * Sonido 100 % sintetizado con Web Audio (sin archivos de audio, sin red). Sobrio y silenciable.
 *
 * - El contexto de audio solo se crea tras el primer toque del jugador (política de los navegadores).
 * - Cada sonido es una función (contexto, destino, tiempoInicio): por eso se puede reproducir en
 *   vivo y también "renderizar" fuera de línea (RN.audio.renderizar) para medirlo y exportarlo a .wav
 *   desde las pruebas (tools/qa.mjs audio).
 * - Volumen maestro y qué sonidos suenan se ajustan en RN_CONFIG.audio (js/config.js).
 */
(function () {
  'use strict';

  const RN = (window.RN = window.RN || {});

  const CFGA = (window.RN_CONFIG && window.RN_CONFIG.audio) || {};
  const VOLUMEN = typeof CFGA.volumenMaestro === 'number' ? CFGA.volumenMaestro : 0.2;

  let ctx = null;
  let maestro = null;
  let silenciado = false;
  let ambiente = null;

  function asegurar() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      ctx = new AC();
      maestro = ctx.createGain();
      maestro.gain.value = silenciado ? 0 : VOLUMEN;
      maestro.connect(ctx.destination);
    } catch (e) {
      ctx = null;
    }
    return ctx;
  }

  /** Debe llamarse desde un toque del jugador para poder sonar. */
  function activar() {
    const c = asegurar();
    if (c && c.state === 'suspended') c.resume().catch(function () { /* sin permiso: queda en silencio */ });
  }

  // ------------------------------------------------------------ primitivas

  /** Tono con envolvente. `retardo` y la duración están en segundos desde t0. */
  function tono(c, destino, t0, frecuencia, duracion, tipo, volumen, retardo, hasta) {
    const t = t0 + (retardo || 0);
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = tipo || 'square';
    osc.frequency.setValueAtTime(frecuencia, t);
    if (hasta) osc.frequency.exponentialRampToValueAtTime(hasta, t + duracion);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(volumen || 0.4, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duracion);
    osc.connect(g);
    g.connect(destino);
    osc.start(t);
    osc.stop(t + duracion + 0.05);
  }

  /** Ráfaga de ruido filtrado que se apaga sola (glitch, "h" de la risa, tecleo). */
  function ruido(c, destino, t0, duracion, volumen, frecuencia, q) {
    const n = Math.max(1, Math.floor(c.sampleRate * duracion));
    const buffer = c.createBuffer(1, n, c.sampleRate);
    const datos = buffer.getChannelData(0);
    for (let i = 0; i < n; i++) datos[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const fuente = c.createBufferSource();
    fuente.buffer = buffer;
    const filtro = c.createBiquadFilter();
    filtro.type = 'bandpass';
    filtro.frequency.value = frecuencia || 1800;
    filtro.Q.value = q || 1;
    const g = c.createGain();
    g.gain.value = volumen || 0.5;
    fuente.connect(filtro);
    filtro.connect(g);
    g.connect(destino);
    fuente.start(t0);
  }

  // ------------------------------------------------------------ voz (risa)

  /**
   * Vocales como formantes: [frecuencia Hz, Q, ganancia]. Una voz de garganta grave (diente de sierra)
   * pasada por estos filtros suena a "aaa" o "uuu".
   */
  const FORMANTES = {
    a: [[800, 5, 5], [1250, 6, 3.5], [2600, 8, 1.2]],
    u: [[320, 5, 5], [800, 6, 2], [2200, 8, 0.5]],
  };

  /** Saturación suave: da aspereza a la voz y evita que se pase de volumen. */
  const CURVA = (function () {
    const n = 512;
    const c = new Float32Array(n);
    for (let i = 0; i < n; i++) c[i] = Math.tanh(3 * ((i * 2) / (n - 1) - 1));
    return c;
  })();

  /**
   * Una sílaba: voz + octava inferior ("demoníaca"), vibrato, formantes, saturación y, en las
   * "a", un soplo de aire al inicio (la "j" de "ja").
   * s = { v:'a'|'u', t, dur, f0, f1, vol, vibrato? }  (t = inicio, f0→f1 = caída de tono en Hz)
   */
  function silaba(c, salida, t0, s) {
    const t = t0 + s.t;
    const suma = c.createGain();
    const fuente = c.createGain();

    const voz = c.createOscillator();
    voz.type = 'sawtooth';
    voz.frequency.setValueAtTime(s.f0, t);
    voz.frequency.exponentialRampToValueAtTime(s.f1, t + s.dur);
    const sub = c.createOscillator();
    sub.type = 'sawtooth';
    sub.frequency.setValueAtTime(s.f0 / 2, t);
    sub.frequency.exponentialRampToValueAtTime(s.f1 / 2, t + s.dur);
    const gVoz = c.createGain();
    gVoz.gain.value = 0.7;
    const gSub = c.createGain();
    gSub.gain.value = 0.45;
    voz.connect(gVoz);
    sub.connect(gSub);
    gVoz.connect(fuente);
    gSub.connect(fuente);

    // Vibrato (más marcado en la "AAA" final).
    const lfo = c.createOscillator();
    lfo.frequency.value = s.vibrato ? 6.5 : 5;
    const prof = c.createGain();
    prof.gain.value = s.f0 * (s.vibrato ? 0.04 : 0.015);
    lfo.connect(prof);
    prof.connect(voz.frequency);
    prof.connect(sub.frequency);

    FORMANTES[s.v].forEach(function (f) {
      const bp = c.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = f[0];
      bp.Q.value = f[1];
      const g = c.createGain();
      g.gain.value = f[2];
      fuente.connect(bp);
      bp.connect(g);
      g.connect(suma);
    });

    const saturador = c.createWaveShaper();
    saturador.curve = CURVA;
    const env = c.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(s.vol, t + 0.025);
    env.gain.exponentialRampToValueAtTime(0.0001, t + s.dur);
    suma.connect(saturador);
    saturador.connect(env);
    env.connect(salida);

    [voz, sub, lfo].forEach(function (o) { o.start(t); o.stop(t + s.dur + 0.05); });
    if (s.v === 'a') ruido(c, salida, t, 0.05, 0.22 * s.vol, 2800, 1.5);
  }

  /** Risa LARGA (≈ 4 s): "Mmmmu… ja, ja, ja, ja, ja, ja, ja… ¡JAAAAAAA!". Se va frenando y el tono baja. */
  const RISA = [
    { v: 'u', t: 0.00, dur: 0.45, f0: 100, f1: 122, vol: 0.50 },
    { v: 'a', t: 0.60, dur: 0.20, f0: 152, f1: 114, vol: 0.62 },
    { v: 'a', t: 0.88, dur: 0.19, f0: 148, f1: 110, vol: 0.60 },
    { v: 'a', t: 1.16, dur: 0.19, f0: 145, f1: 106, vol: 0.58 },
    { v: 'a', t: 1.45, dur: 0.19, f0: 141, f1: 103, vol: 0.55 },
    { v: 'a', t: 1.75, dur: 0.19, f0: 138, f1: 100, vol: 0.52 },
    { v: 'a', t: 2.06, dur: 0.20, f0: 134, f1: 96, vol: 0.50 },
    { v: 'a', t: 2.40, dur: 0.20, f0: 130, f1: 92, vol: 0.50 },
    { v: 'a', t: 2.78, dur: 1.35, f0: 126, f1: 60, vol: 0.64, vibrato: true },
  ];

  /** Risa MEDIA (≈ 2,3 s): la que suena en los ataques 2.º y 3.º para no cansar. */
  const RISA_MEDIA = [
    { v: 'u', t: 0.00, dur: 0.38, f0: 105, f1: 120, vol: 0.50 },
    { v: 'a', t: 0.48, dur: 0.20, f0: 150, f1: 112, vol: 0.62 },
    { v: 'a', t: 0.74, dur: 0.19, f0: 146, f1: 108, vol: 0.58 },
    { v: 'a', t: 1.00, dur: 0.19, f0: 142, f1: 104, vol: 0.54 },
    { v: 'a', t: 1.27, dur: 0.19, f0: 138, f1: 100, vol: 0.50 },
    { v: 'a', t: 1.55, dur: 0.20, f0: 134, f1: 96, vol: 0.46 },
    { v: 'a', t: 1.88, dur: 0.78, f0: 128, f1: 70, vol: 0.62, vibrato: true },
  ];

  /** Risita corta y más aguda: "ja, ja, jaaa" (cuando se cae una defensa). */
  const RISITA = [
    { v: 'a', t: 0.00, dur: 0.12, f0: 175, f1: 142, vol: 0.55 },
    { v: 'a', t: 0.18, dur: 0.12, f0: 170, f1: 138, vol: 0.52 },
    { v: 'a', t: 0.36, dur: 0.24, f0: 165, f1: 100, vol: 0.55 },
  ];

  /** Reproduce una secuencia de sílabas con un poco de eco (rebote corto: da cuerpo sin duplicar sílabas). */
  function voces(c, destino, t0, secuencia, eco) {
    const bus = c.createGain();
    bus.connect(destino);
    const nodos = [bus];
    if (eco) {
      const retardo = c.createDelay(0.5);
      retardo.delayTime.value = 0.09;
      const realim = c.createGain();
      realim.gain.value = 0.25;
      const filtro = c.createBiquadFilter();
      filtro.type = 'lowpass';
      filtro.frequency.value = 2200;
      const humedo = c.createGain();
      humedo.gain.value = 0.3;
      bus.connect(retardo);
      retardo.connect(filtro);
      filtro.connect(humedo);
      humedo.connect(destino);
      filtro.connect(realim);
      realim.connect(retardo);
      nodos.push(retardo, realim, filtro, humedo);
    }
    secuencia.forEach(function (s) { silaba(c, bus, t0, s); });
    // El eco se desconecta cuando ya no se oye (evita que el grafo de audio crezca con cada risa).
    const fin = secuencia.reduce(function (m, s) { return Math.max(m, s.t + s.dur); }, 0);
    setTimeout(function () {
      nodos.forEach(function (n) { try { n.disconnect(); } catch (e) { /* ya libre */ } });
    }, (fin + 2.5) * 1000);
  }

  // ----------------------------------------------------------- catálogo

  /** Todos los sonidos: (contexto, destino, tiempoInicio). */
  const SONIDOS = {
    clic: function (c, d, t) { tono(c, d, t, 660, 0.05, 'square', 0.25); },
    notificacion: function (c, d, t) { tono(c, d, t, 520, 0.09, 'sine', 0.4); tono(c, d, t, 780, 0.14, 'sine', 0.4, 0.1); },
    bien: function (c, d, t) { tono(c, d, t, 880, 0.07, 'square', 0.25); tono(c, d, t, 1175, 0.09, 'square', 0.25, 0.07); },
    error: function (c, d, t) { tono(c, d, t, 180, 0.28, 'sawtooth', 0.45, 0, 90); },
    glitch: function (c, d, t) { ruido(c, d, t, 0.16, 0.5); tono(c, d, t, 90, 0.2, 'sawtooth', 0.4, 0.02, 40); },
    exito: function (c, d, t) { [523, 659, 784, 1047].forEach(function (f, i) { tono(c, d, t, f, 0.22, 'triangle', 0.4, i * 0.12); }); },
    fracaso: function (c, d, t) { [392, 330, 262, 196].forEach(function (f, i) { tono(c, d, t, f, 0.3, 'sawtooth', 0.35, i * 0.16, f * 0.9); }); },
    /** Tres golpecitos de teclado por línea del terminal. */
    tecleo: function (c, d, t) { [0, 0.05, 0.1].forEach(function (r) { ruido(c, d, t + r, 0.025, 0.8, 2600, 2); }); },
    /** Reloj que apremia cuando queda poco tiempo. */
    tictac: function (c, d, t) { tono(c, d, t, 1000, 0.03, 'square', 0.35); },
    risa: function (c, d, t) { voces(c, d, t, RISA, true); },
    risaMedia: function (c, d, t) { voces(c, d, t, RISA_MEDIA, true); },
    /** Apagado de monitor: barrido grave que cae y un "clic" final. */
    apagado: function (c, d, t) { tono(c, d, t, 520, 0.42, 'sawtooth', 0.35, 0, 40); ruido(c, d, t, 0.12, 0.3, 3000, 0.8); tono(c, d, t, 2000, 0.02, 'square', 0.2, 0.42); },
    /** Pitido corto de arranque (líneas del BIOS). */
    bip: function (c, d, t) { tono(c, d, t, 1400, 0.05, 'square', 0.18); },
    /** Golpe grave cuando irrumpe la calavera. */
    golpe: function (c, d, t) { tono(c, d, t, 110, 0.38, 'sine', 0.8, 0, 32); ruido(c, d, t, 0.2, 0.5, 400, 0.7); },
    risita: function (c, d, t) { voces(c, d, t, RISITA, true); },
  };

  /** Reproduce un sonido ahora (o dentro de `retardo` segundos). No hace nada si está en silencio. */
  function reproducir(nombre, retardo) {
    const c = asegurar();
    if (!c || silenciado || !SONIDOS[nombre]) return;
    SONIDOS[nombre](c, maestro, c.currentTime + (retardo || 0));
  }

  /**
   * Para pruebas: renderiza un sonido fuera de línea y devuelve sus muestras (mono, 44,1 kHz) con el
   * mismo volumen maestro que en el juego.
   * @param {string} nombre
   * @param {number=} segundos  duración del búfer (por defecto 4)
   * @returns {Promise<{muestras: Float32Array, frecuencia: number}>}
   */
  function renderizar(nombre, segundos) {
    const OC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    const frecuencia = 44100;
    const off = new OC(1, Math.ceil(frecuencia * (segundos || 4)), frecuencia);
    const m = off.createGain();
    m.gain.value = VOLUMEN;
    m.connect(off.destination);
    SONIDOS[nombre](off, m, 0.02);
    return off.startRendering().then(function (buf) {
      return { muestras: buf.getChannelData(0), frecuencia: frecuencia };
    });
  }

  // --------------------------------------------------------------- ambiente

  /** Detiene el sonido de fondo (zumbido + sirena) si lo hay. */
  function detenerAmbiente() {
    if (!ambiente) return;
    const a = ambiente;
    ambiente = null;
    try {
      a.ganancia.gain.setTargetAtTime(0, ctx.currentTime, 0.15);
      a.nodos.forEach(function (n) { n.stop(ctx.currentTime + 0.6); });
    } catch (e) { /* ya detenido */ }
  }

  /**
   * Zumbido grave con una sirena muy lenta (0,7 Hz, sin golpes bruscos): tensión sin sobresaltos.
   * @param {'hack'|'calma'} tipo
   */
  function iniciarAmbiente(tipo) {
    const c = asegurar();
    detenerAmbiente();
    if (!c || silenciado) return;
    const ganancia = c.createGain();
    ganancia.gain.value = 0.0001;
    ganancia.gain.setTargetAtTime(tipo === 'hack' ? 0.5 : 0.25, c.currentTime, 0.4);
    ganancia.connect(maestro);

    const zumbido = c.createOscillator();
    zumbido.type = 'sawtooth';
    zumbido.frequency.value = tipo === 'hack' ? 55 : 48;
    const filtro = c.createBiquadFilter();
    filtro.type = 'lowpass';
    filtro.frequency.value = 220;
    zumbido.connect(filtro);
    filtro.connect(ganancia);
    zumbido.start();

    const nodos = [zumbido];
    if (tipo === 'hack') {
      const sirena = c.createOscillator();
      sirena.type = 'triangle';
      sirena.frequency.value = 520;
      const lfo = c.createOscillator();
      lfo.frequency.value = 0.7;
      const profundidad = c.createGain();
      profundidad.gain.value = 90;
      lfo.connect(profundidad);
      profundidad.connect(sirena.frequency);
      const gs = c.createGain();
      gs.gain.value = 0.12;
      sirena.connect(gs);
      gs.connect(ganancia);
      sirena.start();
      lfo.start();
      nodos.push(sirena, lfo);
    }
    ambiente = { ganancia: ganancia, nodos: nodos };
  }

  /** Activa o desactiva todo el sonido. */
  function silenciar(valor) {
    silenciado = !!valor;
    if (silenciado) detenerAmbiente();
    if (maestro) maestro.gain.value = silenciado ? 0 : VOLUMEN;
  }

  /** Suspende el audio (pestaña oculta) o lo reanuda. */
  function pausar(valor) {
    if (!ctx) return;
    (valor ? ctx.suspend() : ctx.resume()).catch(function () { /* nada que hacer */ });
  }

  const api = {
    activar: activar,
    silenciar: silenciar,
    pausar: pausar,
    iniciarAmbiente: iniciarAmbiente,
    detenerAmbiente: detenerAmbiente,
    renderizar: renderizar,
    nombres: Object.keys(SONIDOS),
    volumenMaestro: VOLUMEN,
  };
  Object.keys(SONIDOS).forEach(function (n) {
    /** Cada sonido del catálogo como función: RN.audio.risa(), RN.audio.clic(), … (retardo opcional en s). */
    api[n] = function (retardo) { reproducir(n, retardo); };
  });
  RN.audio = api;
})();
