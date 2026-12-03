/**
 * Utilidades de presentación: creación segura de DOM, ámbitos de temporizadores que se
 * limpian solos, lluvia de código, vibración y preferencias. Sin red, sin innerHTML.
 */
(function () {
  'use strict';

  const RN = (window.RN = window.RN || {});

  /**
   * Crea un elemento. Los textos siempre se insertan como texto (nunca como HTML).
   * @param {string} tag
   * @param {Object=} props  class, texto, on<Evento>, dataset, o cualquier atributo
   * @param {...(Node|string|null|false)} hijos
   * @returns {HTMLElement}
   */
  function h(tag, props) {
    const el = document.createElement(tag);
    if (props) {
      Object.keys(props).forEach(function (k) {
        const v = props[k];
        if (v == null || v === false) return;
        if (k === 'class') el.className = v;
        else if (k === 'texto') el.textContent = v;
        else if (k === 'dataset') Object.keys(v).forEach(function (d) { el.dataset[d] = v[d]; });
        else if (k.indexOf('on') === 0 && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
        else el.setAttribute(k, v === true ? '' : String(v));
      });
    }
    for (let i = 2; i < arguments.length; i++) {
      [arguments[i]].flat(Infinity).forEach(function (c) {
        if (c == null || c === false) return;
        el.append(c.nodeType ? c : document.createTextNode(String(c)));
      });
    }
    return el;
  }

  /** Clona una plantilla <template id="..."> del index.html. */
  function clonarPlantilla(id) {
    const t = document.getElementById(id);
    return t.content.firstElementChild.cloneNode(true);
  }

  // ---------------------------------------------------------------- ámbitos

  /**
   * Un ámbito agrupa temporizadores y animaciones para detenerlos todos de una vez.
   * Cada pantalla y cada minijuego usa el suyo: así nada queda corriendo al cambiar de escena.
   */
  function crearAmbito() {
    let limpiezas = [];
    let vivo = true;
    return {
      /** Registra una función que se ejecutará al limpiar. */
      registrar: function (fn) { limpiezas.push(fn); return fn; },
      timeout: function (fn, ms) {
        const id = setTimeout(function () { if (vivo) fn(); }, ms);
        limpiezas.push(function () { clearTimeout(id); });
        return id;
      },
      intervalo: function (fn, ms) {
        const id = setInterval(function () { if (vivo) fn(); }, ms);
        limpiezas.push(function () { clearInterval(id); });
        return id;
      },
      /**
       * Bucle por fotograma. fn(dtSeg, tSeg) devuelve false para detenerse.
       * dt se acota a 0.1 s para que una pestaña en segundo plano no dé saltos enormes.
       */
      cuadros: function (fn) {
        let id = 0;
        let previo = performance.now();
        const inicio = previo;
        const bucle = function (ahora) {
          if (!vivo) return;
          const dt = Math.min(0.1, (ahora - previo) / 1000);
          previo = ahora;
          if (fn(dt, (ahora - inicio) / 1000) !== false) id = requestAnimationFrame(bucle);
        };
        id = requestAnimationFrame(bucle);
        limpiezas.push(function () { cancelAnimationFrame(id); });
      },
      get vivo() { return vivo; },
      limpiar: function () {
        vivo = false;
        const l = limpiezas;
        limpiezas = [];
        l.forEach(function (f) { try { f(); } catch (e) { /* limpieza best-effort */ } });
      },
    };
  }

  // ---------------------------------------------------------- preferencias

  const prefs = (function () {
    function leer(clave, porDefecto) {
      try {
        const v = window.localStorage.getItem('rn:' + clave);
        return v === null ? porDefecto : v;
      } catch (e) { return porDefecto; }
    }
    function guardar(clave, valor) {
      try { window.localStorage.setItem('rn:' + clave, String(valor)); } catch (e) { /* sin almacenamiento: no pasa nada */ }
    }
    return { leer: leer, guardar: guardar };
  })();

  /** ¿El jugador pidió menos movimiento (sistema operativo o botón del juego)? */
  function efectosReducidos() {
    return document.documentElement.classList.contains('reducido');
  }

  /** Vibración corta (solo si el navegador la ofrece y no hay efectos reducidos). */
  function vibrar(patron) {
    if (efectosReducidos()) return;
    // Los navegadores solo permiten vibrar tras un toque del jugador; sin él ni se intenta.
    const ua = navigator.userActivation;
    if (ua && !ua.hasBeenActive) return;
    try { if (navigator.vibrate) navigator.vibrate(patron); } catch (e) { /* no soportado */ }
  }

  /** Dispara un evento propio del juego (prefijo rn:). */
  function emitir(nombre, detalle) {
    document.dispatchEvent(new CustomEvent('rn:' + nombre, { detail: detalle }));
  }

  // --------------------------------------------------------- lluvia de código

  /**
   * Lluvia de caracteres sobre un <canvas> de fondo. Va a ~15 fps, se detiene cuando no
   * se usa y, con efectos reducidos, dibuja un solo cuadro quieto.
   */
  function crearLluvia(canvas) {
    const ctx = canvas.getContext('2d');
    const CARACTERES = '01ABCDEF<>/{}$#%&*+=';
    const TAM = 16;
    let columnas = [];
    let timer = 0;
    let color = '#35ff7a';

    function medir() {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      const n = Math.ceil(canvas.width / TAM);
      columnas = [];
      for (let i = 0; i < n; i++) columnas.push(Math.floor(Math.random() * (canvas.height / TAM)));
    }

    function pintar() {
      ctx.fillStyle = 'rgba(4, 7, 10, 0.12)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = color;
      ctx.font = TAM + 'px monospace';
      for (let i = 0; i < columnas.length; i++) {
        const ch = CARACTERES.charAt(Math.floor(Math.random() * CARACTERES.length));
        ctx.fillText(ch, i * TAM, columnas[i] * TAM);
        if (columnas[i] * TAM > canvas.height && Math.random() > 0.96) columnas[i] = 0;
        columnas[i]++;
      }
    }

    function detener() {
      clearInterval(timer);
      timer = 0;
      canvas.classList.remove('visible');
    }

    function iniciar(colorNuevo) {
      detener();
      color = colorNuevo || color;
      medir();
      ctx.fillStyle = '#04070a';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      canvas.classList.add('visible');
      if (efectosReducidos()) {
        for (let i = 0; i < 40; i++) pintar();
        return;
      }
      timer = setInterval(pintar, 66);
    }

    window.addEventListener('resize', function () { if (timer) medir(); });
    return { iniciar: iniciar, detener: detener };
  }

  RN.fx = {
    h: h,
    clonarPlantilla: clonarPlantilla,
    crearAmbito: crearAmbito,
    prefs: prefs,
    efectosReducidos: efectosReducidos,
    vibrar: vibrar,
    emitir: emitir,
    crearLluvia: crearLluvia,
  };
})();
