/**
 * Minijuegos para frenar el hackeo. Cada uno es una función iniciar(raiz, ctx) que dibuja su
 * interfaz en `raiz` y avisa el resultado con ctx.terminar(ok, detalle) (solo cuenta la primera vez).
 *
 * ctx = {
 *   rng, dificultad (0..1), ambito (temporizadores que se limpian solos), contenido, logica, audio,
 *   reloj: { pausar(), reanudar() }   // el reloj de la ronda lo lleva la pantalla
 *   terminar(ok, detalle)
 * }
 * Un minijuego puede devolver { alExpirar() } si necesita hacer algo cuando se acaba el tiempo.
 */
(function () {
  'use strict';

  const RN = (window.RN = window.RN || {});
  const h = RN.fx.h;

  function lerp(a, b, t) { return a + (b - a) * t; }

  // ------------------------------------------------------------- cortafuegos

  function cortafuegos(raiz, ctx) {
    const d = ctx.dificultad;
    const K = ctx.config.minijuegos.cortafuegos;
    const objetivo = K.objetivo;
    const brechasMax = K.brechasMax;
    const erroresMax = K.erroresMax;
    const intervaloMs = lerp(K.intervaloFacilMs, K.intervaloDificilMs, d);
    const caidaMs = lerp(K.caidaFacilMs, K.caidaDificilMs, d);
    let bloqueados = 0;
    let brechas = 0;
    let errores = 0;
    let cerrado = false;
    let primero = true;

    const leyenda = h('div', { class: 'cf-leyenda' },
      h('span', { class: 'cf-ley cf-ley--mal' }, h('b', { 'aria-hidden': 'true' }, '☠'), ' VIRUS ROJO: tócalo'),
      h('span', { class: 'cf-ley cf-ley--ok' }, h('b', { 'aria-hidden': 'true' }, '✔'), ' ARCHIVO VERDE: déjalo caer'));
    const cDestruidos = h('strong');
    const cBrechas = h('strong');
    const cErrores = h('strong');
    const marcador = h('div', { class: 'cf-marcador', 'aria-live': 'polite' },
      h('span', {}, 'Virus destruidos ', cDestruidos),
      h('span', {}, 'Llegaron abajo ', cBrechas),
      h('span', {}, 'Verdes tocados ', cErrores));
    const ayuda = h('p', { class: 'cf-ayuda', 'aria-hidden': 'true' }, 'Toca los virus rojos antes de que lleguen abajo');
    const area = h('div', { class: 'cf-area', role: 'group', 'aria-label': 'Zona de archivos que caen' },
      ayuda,
      h('div', { class: 'cf-nucleo', 'aria-hidden': 'true' }, 'TU SISTEMA · no dejes pasar virus'));
    raiz.append(leyenda, marcador, area);

    function pintar() {
      cDestruidos.textContent = bloqueados + ' de ' + objetivo;
      cBrechas.textContent = brechas + ' de ' + brechasMax;
      cErrores.textContent = errores + ' de ' + erroresMax;
    }

    function revisar() {
      if (cerrado) return;
      if (bloqueados >= objetivo) { cerrado = true; ctx.terminar(true); }
      else if (errores >= erroresMax) { cerrado = true; ctx.terminar(false, 'Tocaste demasiados archivos verdes (eran seguros).'); }
      else if (brechas >= brechasMax) { cerrado = true; ctx.terminar(false, 'Se colaron demasiados virus en tu sistema.'); }
    }

    function lanzar() {
      if (cerrado) return;
      const malicioso = primero ? true : ctx.rng() >= K.probSeguro;
      primero = false;
      const paquete = h('button', {
        type: 'button',
        class: 'paquete ' + (malicioso ? 'mal' : 'ok'),
        'aria-label': malicioso ? 'Virus: tócalo' : 'Archivo seguro: déjalo caer',
      }, h('span', { class: 'paquete-icono', 'aria-hidden': 'true' }, malicioso ? '☠' : '✔'),
      h('span', { class: 'paquete-nombre', 'aria-hidden': 'true' }, malicioso ? 'VIRUS' : 'SEGURO'));
      paquete.style.left = (4 + ctx.rng() * 72).toFixed(1) + '%';
      paquete.style.animationDuration = Math.round(caidaMs) + 'ms';
      paquete.addEventListener('click', function () {
        if (cerrado || paquete.dataset.listo) return;
        paquete.dataset.listo = '1';
        ayuda.hidden = true;
        if (malicioso) { bloqueados++; ctx.audio.bien(); paquete.classList.add('bloqueado'); }
        else { errores++; ctx.audio.error(); paquete.classList.add('error'); }
        pintar();
        ctx.ambito.timeout(function () { paquete.remove(); }, 220);
        revisar();
      });
      paquete.addEventListener('animationend', function () {
        if (paquete.dataset.listo) return;
        if (malicioso && !cerrado) { brechas++; ctx.audio.error(); pintar(); revisar(); }
        paquete.remove();
      });
      area.append(paquete);
    }

    pintar();
    lanzar();
    ctx.ambito.intervalo(lanzar, intervaloMs);
  }

  // --------------------------------------------------------- código de verificación

  function codigo(raiz, ctx) {
    const L = ctx.logica;
    const largo = L.largoCodigo(ctx.dificultad);
    const clave = L.generarCodigo(ctx.rng, largo);
    const mostrarMs = 700 + 550 * largo;
    let escrito = '';
    let listo = false;

    const barra = h('div', { class: 'sms-barra', 'aria-hidden': 'true' }, h('span'));
    const sms = h('div', { class: 'sms' },
      h('p', { class: 'sms-cab' }, 'SMS · VERIFICACIÓN'),
      h('p', { class: 'sms-cuerpo' }, 'Tu código de verificación es:'),
      h('strong', { class: 'sms-codigo' }, clave.split('').join(' ')),
      h('p', { class: 'sms-cuerpo' }, 'Nunca lo compartas con nadie.'),
      barra);
    raiz.append(sms);
    ctx.reloj.pausar();

    const relleno = barra.firstElementChild;
    relleno.style.transitionDuration = mostrarMs + 'ms';
    requestAnimationFrame(function () { requestAnimationFrame(function () { relleno.style.width = '0%'; }); });

    ctx.ambito.timeout(function () {
      sms.remove();
      armarTeclado();
      ctx.reloj.reanudar();
    }, mostrarMs);

    function armarTeclado() {
      listo = true;
      const pantalla = h('div', { class: 'mfa-pantalla', 'aria-live': 'polite' });
      const teclas = h('div', { class: 'mfa-teclas', role: 'group', 'aria-label': 'Teclado numérico' });
      const pintar = function () {
        const partes = [];
        for (let i = 0; i < largo; i++) partes.push(escrito.charAt(i) || '_');
        pantalla.textContent = partes.join(' ');
      };
      const pulsar = function (digito) {
        if (!listo || escrito.length >= largo) return;
        escrito += digito;
        ctx.audio.clic();
        pintar();
        if (escrito.length === largo) {
          listo = false;
          if (escrito === clave) ctx.terminar(true);
          else { ctx.audio.error(); ctx.terminar(false, 'El código correcto era ' + clave + '.'); }
        }
      };
      const borrar = function () {
        if (!listo) return;
        escrito = escrito.slice(0, -1);
        pintar();
      };
      ['1', '2', '3', '4', '5', '6', '7', '8', '9'].forEach(function (n) {
        teclas.append(h('button', { type: 'button', class: 'tecla', onclick: function () { pulsar(n); } }, n));
      });
      teclas.append(
        h('button', { type: 'button', class: 'tecla tecla--borrar', 'aria-label': 'Borrar último dígito', onclick: borrar }, '⌫'),
        h('button', { type: 'button', class: 'tecla', onclick: function () { pulsar('0'); } }, '0'),
        h('span'));
      raiz.append(h('p', { class: 'mini-estado' }, 'Escribe el código de ' + largo + ' dígitos'), pantalla, teclas);
      pintar();

      const alTeclado = function (e) {
        if (e.key >= '0' && e.key <= '9') pulsar(e.key);
        else if (e.key === 'Backspace') borrar();
      };
      document.addEventListener('keydown', alTeclado);
      ctx.ambito.registrar(function () { document.removeEventListener('keydown', alTeclado); });
    }
  }

  // ------------------------------------------------------------- cuarentena

  function cuarentena(raiz, ctx) {
    const L = ctx.logica;
    const A = ctx.contenido.minijuegos.archivos;
    const nombres = L.barajar(L.elegir(A.infectados, 4, ctx.rng).concat(L.elegir(A.limpios, 5, ctx.rng)), ctx.rng);
    const total = nombres.filter(L.esArchivoSospechoso).length;
    const erroresMax = 2;
    let aislados = 0;
    let errores = 0;
    let cerrado = false;

    const estado = h('p', { class: 'mini-estado' });
    const rejilla = h('div', { class: 'ar-rejilla', role: 'group', 'aria-label': 'Archivos del equipo' });
    raiz.append(estado, rejilla);

    function pintar() {
      estado.textContent = 'Aislados ' + aislados + '/' + total + ' · Errores ' + errores + '/' + erroresMax;
    }

    nombres.forEach(function (nombre) {
      const sospechoso = L.esArchivoSospechoso(nombre);
      const ext = nombre.indexOf('.') === -1 ? '' : nombre.split('.').pop().toUpperCase();
      // Permite cortar el nombre después de "_" y "." (con <wbr>) en vez de a mitad de palabra.
      const partes = nombre.split(/([_.])/).map(function (p) { return p === '_' || p === '.' ? [p, h('wbr')] : p; });
      const boton = h('button', { type: 'button', class: 'archivo' },
        h('span', { class: 'archivo-ext', 'aria-hidden': 'true' }, ext || '?'),
        h('span', { class: 'archivo-nombre' }, partes));
      boton.addEventListener('click', function () {
        if (cerrado || boton.disabled) return;
        boton.disabled = true;
        if (sospechoso) {
          aislados++;
          boton.classList.add('aislado');
          boton.append(h('span', { class: 'archivo-marca' }, 'EN CUARENTENA'));
          ctx.audio.bien();
        } else {
          errores++;
          boton.classList.add('falso');
          boton.append(h('span', { class: 'archivo-marca' }, 'ERA LEGÍTIMO'));
          ctx.audio.error();
        }
        pintar();
        if (aislados >= total) { cerrado = true; ctx.terminar(true); }
        else if (errores >= erroresMax) { cerrado = true; ctx.terminar(false, 'Aislaste archivos legítimos.'); }
      });
      rejilla.append(boton);
    });
    pintar();
  }

  // -------------------------------------------------------------- phishing

  function phishing(raiz, ctx) {
    const L = ctx.logica;
    const juegos = L.elegir(ctx.contenido.minijuegos.phishing, 2, ctx.rng);
    let indice = 0;
    let bloqueado = false;

    const estado = h('p', { class: 'mini-estado' });
    const lista = h('div', { class: 'ph-lista', role: 'group', 'aria-label': 'Correos recibidos' });
    const pista = h('p', { class: 'ph-pista', 'aria-live': 'polite' });
    raiz.append(estado, lista, pista);

    function mostrar() {
      bloqueado = false;
      pista.textContent = '';
      pista.className = 'ph-pista';
      lista.replaceChildren();
      estado.textContent = 'Correo ' + (indice + 1) + ' de ' + juegos.length + ': toca el FALSO';
      const botones = L.barajar(juegos[indice], ctx.rng).map(function (c) {
        const b = h('button', { type: 'button', class: 'correo' },
          h('span', { class: 'correo-de' }, c.de),
          h('strong', { class: 'correo-asunto' }, c.asunto),
          h('span', { class: 'correo-ext' }, c.extracto));
        b.addEventListener('click', function () { elegir(c, b, botones); });
        b.datos = c;
        return b;
      });
      botones.forEach(function (b) { lista.append(b); });
    }

    function elegir(correo, boton, botones) {
      if (bloqueado) return;
      bloqueado = true;
      ctx.reloj.pausar();
      if (correo.falso) {
        boton.classList.add('acierto');
        ctx.audio.bien();
        pista.textContent = '✔ Bien visto: ' + correo.pista;
        pista.classList.add('ph-pista--ok');
        ctx.ambito.timeout(function () {
          indice++;
          if (indice >= juegos.length) { ctx.terminar(true); return; }
          ctx.reloj.reanudar();
          mostrar();
        }, 1200);
      } else {
        const falso = botones.filter(function (b) { return b.datos.falso; })[0];
        boton.classList.add('fallo');
        falso.classList.add('acierto');
        ctx.audio.error();
        pista.textContent = '✖ El falso era otro: ' + falso.datos.pista;
        pista.classList.add('ph-pista--mal');
        ctx.ambito.timeout(function () { ctx.terminar(false, 'Confiaste en un correo legítimo.'); }, 1700);
      }
    }

    mostrar();
  }

  // -------------------------------------------------------------- sincronía

  function sincronia(raiz, ctx) {
    const L = ctx.logica;
    const d = ctx.dificultad;
    const K = ctx.config.minijuegos.sincronia;
    const periodo = lerp(K.periodoFacilSeg, K.periodoDificilSeg, d);
    const necesarios = K.aciertos;
    let aciertos = 0;
    let zona = L.zonaSincronia(d, ctx.rng);
    let cerrado = false;
    let espera = false;
    const inicio = performance.now();
    const segundos = function () { return (performance.now() - inicio) / 1000; };

    const zonaEl = h('div', { class: 'sinc-zona' });
    const marca = h('div', { class: 'sinc-marca' });
    const huella = h('div', { class: 'sinc-huella', hidden: '' });
    const pista = h('div', { class: 'sinc-pista', 'aria-hidden': 'true' }, zonaEl, marca, huella);
    const mensaje = h('p', { class: 'sinc-msg', 'aria-live': 'polite' }, 'Toca cuando la línea amarilla esté dentro de la zona verde.');
    const pips = h('p', { class: 'sinc-pips', 'aria-live': 'polite' });
    const boton = h('button', { type: 'button', class: 'btn btn--peligro sinc-boton' }, 'SINCRONIZAR');
    raiz.append(h('p', { class: 'mini-estado' }, 'Necesitas ' + necesarios + ' aciertos · si fallas, pierdes uno'), pista, mensaje, pips, boton);

    function ubicar() {
      zonaEl.style.left = (zona.inicio * 100).toFixed(1) + '%';
      zonaEl.style.width = ((zona.fin - zona.inicio) * 100).toFixed(1) + '%';
    }
    function pintarPips() {
      let t = '';
      for (let i = 0; i < necesarios; i++) t += i < aciertos ? '◆ ' : '◇ ';
      pips.textContent = t.trim();
    }
    /** Deja una marca donde se juzgó el toque, para que el jugador vea el porqué del resultado. */
    function marcarToque(pos, bien) {
      huella.hidden = false;
      huella.className = 'sinc-huella ' + (bien ? 'sinc-huella--ok' : 'sinc-huella--mal');
      huella.style.left = (pos * 100).toFixed(1) + '%';
      ctx.ambito.timeout(function () { huella.hidden = true; }, 900);
    }

    function tocar() {
      if (cerrado || espera) return;
      const r = L.evaluarToqueSincronia(segundos(), periodo, zona, K.latenciaSeg, K.margen);
      marcarToque(r.pos, r.acierto);
      if (r.acierto) {
        aciertos++;
        ctx.audio.bien();
        mensaje.textContent = '¡Dentro de la zona!';
        if (aciertos >= necesarios) { cerrado = true; pintarPips(); ctx.terminar(true); return; }
        espera = true;
        ctx.ambito.timeout(function () {
          espera = false;
          zona = L.zonaSincronia(d, ctx.rng);
          ubicar();
          mensaje.textContent = 'Bien. La zona cambió de lugar: otra vez.';
        }, K.esperaTrasAciertoMs);
      } else {
        aciertos = Math.max(0, aciertos - 1);
        ctx.audio.error();
        mensaje.textContent = r.pos < zona.inicio ? 'Muy temprano: la línea todavía no llegaba a la zona.' : 'Muy tarde: la línea ya había pasado la zona.';
        pista.classList.remove('sinc-fallo');
        void pista.offsetWidth;
        pista.classList.add('sinc-fallo');
      }
      pintarPips();
    }

    // El toque se juzga al TOCAR (pointerdown), no al soltar; el teclado (Enter/espacio) llega como click sin puntero.
    boton.addEventListener('pointerdown', function (e) { if (e.button === 0 || e.pointerType === 'touch') tocar(); });
    boton.addEventListener('click', function (e) { if (e.detail === 0) tocar(); });

    ubicar();
    pintarPips();
    ctx.ambito.cuadros(function () {
      marca.style.left = (L.posicionOscilante(segundos(), periodo) * 100).toFixed(1) + '%';
      return !cerrado;
    });
    boton.focus({ preventScroll: true });
  }

  // ----------------------------------------------------------- forjar clave

  function clave(raiz, ctx) {
    const L = ctx.logica;
    const K = ctx.contenido.minijuegos.clave;
    const tipos = function (lista, n, tipo) {
      return L.elegir(lista, n, ctx.rng).map(function (texto) { return { texto: texto, tipo: tipo }; });
    };
    const piezas = L.barajar(
      tipos(K.palabras, 5, 'palabra').concat(tipos(K.numeros, 2, 'numero'), tipos(K.simbolos, 2, 'simbolo'), tipos(K.trampas, 3, 'trampa')),
      ctx.rng);
    let seleccion = [];

    const pantalla = h('p', { class: 'clave-pantalla', 'aria-live': 'polite' });
    const relleno = h('span');
    const etiqueta = h('span', { class: 'clave-etiqueta' });
    const medidor = h('div', { class: 'clave-medidor' }, h('div', { class: 'clave-barra', 'aria-hidden': 'true' }, relleno), etiqueta);
    const reglas = h('ul', { class: 'clave-reglas' });
    const rejilla = h('div', { class: 'clave-piezas', role: 'group', 'aria-label': 'Piezas para la contraseña' });
    const cifrar = h('button', { type: 'button', class: 'btn btn--peligro', disabled: true }, 'CIFRAR CLAVE');
    raiz.append(pantalla, medidor, reglas, rejilla, cifrar);

    const botones = piezas.map(function (pieza, i) {
      const b = h('button', { type: 'button', class: 'pieza', 'aria-pressed': 'false' }, pieza.texto);
      b.addEventListener('click', function () {
        const pos = seleccion.indexOf(i);
        if (pos === -1) seleccion.push(i); else seleccion.splice(pos, 1);
        ctx.audio.clic();
        pintar();
      });
      rejilla.append(b);
      return b;
    });

    function regla(ok, texto) {
      return h('li', { class: ok ? 'regla regla--ok' : 'regla' }, (ok ? '✔ ' : '✖ ') + texto);
    }

    function pintar() {
      const ev = L.evaluarClave(seleccion.map(function (i) { return piezas[i]; }));
      pantalla.textContent = ev.texto || '(vacía)';
      relleno.style.width = ev.fuerza + '%';
      relleno.className = ev.fuerza >= 80 ? 'fuerte' : (ev.fuerza >= 45 ? 'media' : 'debil');
      etiqueta.textContent = L.etiquetaFuerza(ev.fuerza);
      reglas.replaceChildren(
        regla(ev.palabras >= 3, '3 palabras o más (' + ev.palabras + ')'),
        regla(ev.numeros >= 1, 'Un número'),
        regla(ev.simbolos >= 1, 'Un símbolo'),
        regla(ev.trampas === 0, 'Nada predecible (1234, qwerty, el año…)'));
      botones.forEach(function (b, i) { b.setAttribute('aria-pressed', seleccion.indexOf(i) !== -1 ? 'true' : 'false'); });
      cifrar.disabled = !ev.ok;
    }

    cifrar.addEventListener('click', function () {
      const ev = L.evaluarClave(seleccion.map(function (i) { return piezas[i]; }));
      if (ev.ok) ctx.terminar(true);
    });
    pintar();
  }

  // ------------------------------------------------------------------ registro

  RN.minijuegos = {
    ids: ['cortafuegos', 'codigo', 'cuarentena', 'phishing', 'sincronia', 'clave'],
    def: {
      cortafuegos: {
        titulo: 'CORTAFUEGOS',
        instruccion: 'Caen archivos. Los ROJOS (☠ VIRUS) son peligrosos: tócalos para destruirlos antes de que lleguen abajo. Los VERDES (✔ SEGURO) son buenos: déjalos caer, no los toques.',
        tiempoFactor: 1.3,
        iniciar: cortafuegos,
      },
      codigo: {
        titulo: 'CÓDIGO DE VERIFICACIÓN',
        instruccion: 'Memoriza el código que llega por SMS y escríbelo. (El reloj espera mientras lo lees.)',
        tiempoFactor: 1.0,
        iniciar: codigo,
      },
      cuarentena: {
        titulo: 'CUARENTENA',
        instruccion: 'Aísla los archivos peligrosos: ejecutables (.exe .scr .bat .js) y con macros (.xlsm .docm). No toques los normales.',
        tiempoFactor: 1.3,
        iniciar: cuarentena,
      },
      phishing: {
        titulo: 'DETECTA EL PHISHING',
        instruccion: 'Toca el correo FALSO. Mira el remitente, la urgencia y los enlaces.',
        tiempoFactor: 1.5,
        iniciar: phishing,
      },
      sincronia: {
        titulo: 'LLAVE DE CIFRADO',
        instruccion: 'Una línea amarilla va de lado a lado. Toca SINCRONIZAR cuando esté DENTRO de la zona verde. Necesitas 3 aciertos; si fallas, pierdes uno.',
        tiempoFactor: 1.1,
        iniciar: sincronia,
      },
      clave: {
        titulo: 'FORJA TU CLAVE',
        instruccion: 'Arma una contraseña fuerte con las piezas: 3 palabras + 1 número + 1 símbolo. Evita lo predecible.',
        tiempoFactor: 1.7,
        iniciar: clave,
      },
    },
  };
})();
