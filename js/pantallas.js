/**
 * Pantallas y flujo del juego. El jugador cree que se inscribe a un evento con un formulario normal y colorido:
 *
 *   intro (formulario de inscripción: nombre y área) → "Enviando…" → ¡HACKEO!  (se congela, se apaga como un
 *   monitor, reinicia, corre código y aparece la calavera) → pregunta 1 (ya como juego) → minijuego(s) para
 *   frenarlo → "sistema restablecido" → pregunta 2 → … → resultado (evitado / caíste).
 *
 * Cada pantalla usa su propio ámbito de temporizadores, que se limpia al cambiar de pantalla.
 */
(function () {
  'use strict';

  const RN = (window.RN = window.RN || {});
  const fx = RN.fx;
  const h = fx.h;
  const A = RN.audio;
  const L = window.RN_LOGICA;
  const CFG = window.RN_CONFIG;
  const C = window.RN_CONTENIDO;
  const T = CFG.tiempos;
  const CA = CFG.audio;

  /** Duración de la risa larga (ms), para quitar la mandíbula animada cuando termina de sonar. */
  const RISA_LARGA_MS = 4300;

  let escena = null;
  let lluvia = null;
  let ambito = fx.crearAmbito();
  let partida = null;

  // ------------------------------------------------------------------ base

  /** Conecta el módulo con el DOM. Se llama una vez al cargar. */
  function iniciarModulo() {
    escena = document.getElementById('escena');
    lluvia = fx.crearLluvia(document.getElementById('lluvia'));
  }

  /**
   * Limpia la pantalla anterior y prepara el ámbito de la nueva.
   * @param {string} nombre  identifica la pantalla (data-pantalla)
   * @param {'form'|'hack'|'ok'|'caida'} modo  tema visual (data-modo)
   */
  function nuevaPantalla(nombre, modo) {
    ambito.limpiar();
    ambito = fx.crearAmbito();
    escena.classList.remove('congelado', 'colapsando');
    escena.style.removeProperty('--colapso');
    document.body.dataset.pantalla = nombre;
    document.body.dataset.modo = modo;
    return ambito;
  }

  function mostrar(nodo) {
    escena.replaceChildren(nodo);
    window.scrollTo(0, 0);
    const foco = nodo.querySelector('[data-foco]');
    (foco || escena).focus({ preventScroll: true });
  }

  function anunciar(texto) {
    document.getElementById('anuncios').textContent = texto;
  }

  function conCanal(texto) { return L.insertarCanal(texto, CFG.canalReporte); }

  /**
   * Muestra líneas de una en una. Con efectos reducidos aparecen todas de golpe.
   * @param {string=} sonido 'tecleo' (por defecto, si está activado en config), 'bip' o 'ninguno'
   * @returns {{saltar: function()}}
   */
  function revelarLineas(amb, contenedor, items, intervaloMs, alFinal, sonido) {
    let i = 0;
    let terminado = false;
    function poner(item) {
      contenedor.append(h('div', { class: 'linea ' + (item.clase || '') }, item.texto));
      contenedor.scrollTop = contenedor.scrollHeight;
      if (terminado) return;
      if (sonido === 'bip') A.bip();
      else if (sonido !== 'ninguno' && CA.tecleo) A.tecleo();
    }
    function fin() {
      if (terminado) return;
      terminado = true;
      alFinal();
    }
    function siguiente() {
      if (terminado) return;
      if (i >= items.length) { fin(); return; }
      poner(items[i++]);
      amb.timeout(siguiente, intervaloMs);
    }
    if (fx.efectosReducidos()) {
      items.forEach(poner);
      amb.timeout(fin, 50);
    } else {
      siguiente();
    }
    return {
      saltar: function () {
        if (terminado) return;
        while (i < items.length) poner(items[i++]);
        fin();
      },
    };
  }

  // ---------------------------------------------------------------- partida

  /**
   * Crea una partida nueva.
   * @param {number=} semilla  fija el azar (para pruebas); por defecto, aleatoria
   */
  function nuevaPartida(semilla) {
    const s = semilla == null ? ((Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0) : semilla;
    const rng = L.crearRng(s);
    partida = {
      semilla: s,
      rng: rng,
      escenarios: L.elegir(C.escenarios, CFG.escenariosPorPartida, rng),
      decisiones: [],
      ataque: null,
      neutralizados: 0,
      vidas: CFG.minijuegos.vidasBase,
      rondas: [],
      cola: L.crearColaMinijuegos(RN.minijuegos.ids, rng),
    };
    return partida;
  }

  /** Solo para pruebas y capturas: contesta por el jugador (las primeras `exposicion` respuestas serán inseguras). */
  function decidirAutomatico(exposicion) {
    partida.decisiones = partida.escenarios.map(function (esc, i) {
      const opcion = esc.opciones.filter(function (o) { return o.riesgo === (i < exposicion); })[0];
      return { escenario: esc, opcion: opcion, riesgo: opcion.riesgo };
    });
  }

  /** Prepara el ataque que provocó la respuesta número `indice` (0 = la primera). */
  function prepararAtaque(indice) {
    const d = partida.decisiones[indice];
    partida.ataque = { indice: indice, plan: L.planAtaque(indice, d.riesgo, CFG), ganadas: 0, fallos: 0 };
  }

  /**
   * Solo para pruebas y capturas: salta directo al resultado con una partida simulada.
   * Requiere haber llamado antes a decidirAutomatico().
   */
  function simularFinal(tipo) {
    const total = partida.escenarios.length;
    prepararAtaque(total - 1);
    if (tipo === 'evitado') {
      partida.neutralizados = total;
      partida.vidas = Math.max(1, CFG.minijuegos.vidasBase - 1);
      partida.rondas = partida.decisiones.map(function () { return { id: 'sim', ok: true, puntos: CFG.puntos.minijuego + 30 }; });
      partida.rondas.push({ id: 'sim', ok: false, puntos: 0 });
    } else {
      partida.neutralizados = Math.max(0, total - 2);
      partida.vidas = 0;
      partida.rondas = [{ id: 'sim', ok: true, puntos: CFG.puntos.minijuego + 20 }];
      for (let i = 0; i < CFG.minijuegos.vidasBase; i++) partida.rondas.push({ id: 'sim', ok: false, puntos: 0 });
    }
    resultado(tipo);
  }

  /** Vuelve a la pantalla de inicio y detiene todo. */
  function salir() {
    A.detenerAmbiente();
    intro();
  }

  // ===================================================== FORMULARIO DE INSCRIPCIÓN (el disfraz)

  function intro() {
    const amb = nuevaPantalla('intro', 'form');
    A.detenerAmbiente();
    lluvia.detener();
    const F = CFG.formulario;
    let enviado = false;
    let puedeGuardar = false;

    const nombre = h('input', { type: 'text', id: 'f-nombre', name: 'nombre', class: 'form-input', autocomplete: 'name', maxlength: '80', required: '', 'aria-describedby': 'f-error' });
    const area = h('input', { type: 'text', id: 'f-area', name: 'area', class: 'form-input', autocomplete: 'off', maxlength: '80', required: '', 'aria-describedby': 'f-error' });
    const casilla = h('input', { type: 'checkbox', id: 'f-acepto', name: 'acepto', 'aria-describedby': 'f-error' });
    const consentimiento = h('label', { class: 'form-consentimiento', hidden: '' }, casilla, h('span', {}, F.consentimiento));
    const error = h('p', { class: 'form-error', id: 'f-error', role: 'alert', hidden: '' });
    const aviso = h('p', { class: 'form-aviso', role: 'note' }, F.aviso);
    // El botón espera a saber si hay dónde guardar: así el aviso de privacidad que se ve es siempre el verdadero.
    const boton = h('button', { type: 'submit', class: 'form-btn', disabled: '' }, F.boton);

    function mostrarError(campo, texto) {
      error.textContent = texto;
      error.hidden = false;
      campo.setAttribute('aria-invalid', 'true');
      campo.focus();
    }

    const formulario = h('form', { class: 'form-tarjeta', novalidate: '' },
      h('p', { class: 'form-texto' }, F.invitacion),
      h('div', { class: 'form-grupo' }, h('label', { for: 'f-nombre', class: 'form-etiqueta' }, F.campoNombre), nombre),
      h('div', { class: 'form-grupo' }, h('label', { for: 'f-area', class: 'form-etiqueta' }, F.campoArea), area),
      consentimiento, error, boton);
    // Al volver a escribir, el aviso de error de antes ya no aplica.
    formulario.addEventListener('input', function () {
      error.hidden = true;
      [nombre, area, casilla].forEach(function (x) { x.removeAttribute('aria-invalid'); });
    });
    formulario.addEventListener('submit', function (e) {
      e.preventDefault();
      if (enviado || boton.disabled) return;
      [nombre, area, casilla].forEach(function (x) { x.removeAttribute('aria-invalid'); });
      error.hidden = true;
      const v = L.validarInscripcion(nombre.value, area.value);
      if (!v.ok) { mostrarError(v.campo === 'nombre' ? nombre : area, v.error); return; }
      if (puedeGuardar && !casilla.checked) { mostrarError(casilla, 'Marca la casilla para poder continuar.'); return; }
      enviado = true;
      A.activar();
      A.clic();
      nuevaPartida();
      const registro = { nombre: v.nombre, area: v.area, guardado: false };
      partida.registro = registro;
      if (puedeGuardar) RN.registro.guardar(v).then(function (ok) { registro.guardado = ok; });
      boton.textContent = 'Enviando';
      boton.classList.add('form-btn--cargando');
      boton.disabled = true;
      [nombre, area, casilla].forEach(function (x) { x.disabled = true; });
      amb.timeout(function () { reiniciar(amb); }, T.enviandoMs);
    });
    RN.registro.disponible().then(function (hayDondeGuardar) {
      if (!amb.vivo) return;
      puedeGuardar = hayDondeGuardar;
      aviso.textContent = hayDondeGuardar ? F.avisoGuardado : F.aviso;
      consentimiento.hidden = !hayDondeGuardar;
      boton.disabled = false;
    });

    mostrar(h('section', { class: 'pantalla form-pantalla form-acento-0', 'aria-label': 'Inicio' },
      h('header', { class: 'form-cabecera' },
        h('p', { class: 'form-emojis', 'aria-hidden': 'true' }, F.emojis),
        h('h1', { class: 'form-titulo-grande' }, F.titulo),
        h('p', { class: 'form-subtitulo' }, F.subtitulo)),
      formulario,
      aviso,
      CFG.organizacion ? h('p', { class: 'pie' }, CFG.organizacion) : null));
  }

  /** Una pregunta del juego (ya con el sistema tomado): lo que se responde decide cuántas rondas hay que superar. */
  function pregunta(i) {
    const amb = nuevaPantalla('pregunta', 'hack');
    lluvia.iniciar('#ff3b4e');
    const esc = partida.escenarios[i];
    const total = partida.escenarios.length;
    const opciones = L.barajar(esc.opciones, partida.rng);
    let elegida = null;
    let enviado = false;

    const boton = h('button', { type: 'submit', class: 'form-btn', disabled: '' }, 'Responder');
    const etiquetas = [];
    const listaOpciones = h('div', { class: 'form-opciones' });
    opciones.forEach(function (op, k) {
      const radio = h('input', { type: 'radio', name: 'q' + i, value: String(k) });
      const etiqueta = h('label', { class: 'form-opcion' },
        radio, h('span', { class: 'form-opcion-marca', 'aria-hidden': 'true' }), h('span', {}, op.texto));
      radio.addEventListener('change', function () {
        if (enviado) return;
        elegida = op;
        etiquetas.forEach(function (e) { e.classList.toggle('elegida', e === etiqueta); });
        boton.disabled = false;
        A.clic();
      });
      etiquetas.push(etiqueta);
      listaOpciones.append(etiqueta);
    });

    const relleno = h('span');
    relleno.style.width = Math.round((100 * (i + 1)) / total) + '%';
    const formulario = h('form', { class: 'form-tarjeta', novalidate: '' },
      h('div', { class: 'form-chip' }, h('span', { class: 'form-chip-icono', 'aria-hidden': 'true' }, esc.icono), esc.categoria),
      esc.detalles.length ? h('dl', { class: 'form-datos' }, esc.detalles.map(function (d) { return [h('dt', {}, d.k), h('dd', {}, d.v)]; })) : null,
      esc.cuerpo.map(function (p) { return h('p', { class: 'form-texto' }, p); }),
      esc.adjunto ? h('p', { class: 'form-adjunto' }, 'Adjunto: ', h('strong', {}, esc.adjunto)) : null,
      h('fieldset', { class: 'form-campo' },
        h('legend', { class: 'form-pregunta', tabindex: '-1', 'data-foco': '' }, esc.pregunta),
        listaOpciones),
      boton);
    formulario.addEventListener('submit', function (e) { e.preventDefault(); enviar(); });

    function enviar() {
      if (enviado || !elegida) return;
      enviado = true;
      A.activar();
      A.clic();
      partida.decisiones.push({ escenario: esc, opcion: elegida, riesgo: elegida.riesgo });
      boton.textContent = 'Analizando';
      boton.classList.add('form-btn--cargando');
      boton.disabled = true;
      [].forEach.call(formulario.querySelectorAll('input'), function (x) { x.disabled = true; });
      amb.timeout(function () { revelarIntento(); }, 700);
    }

    /** El atacante cuenta qué pasó con la respuesta (éxito si fue insegura, intento fallido si fue segura) y empieza la defensa. */
    function revelarIntento() {
      const riesgo = elegida.riesgo;
      const items = [{ texto: '> analizando respuesta ...', clase: 'l-norm' }];
      L.lineasHack([partida.decisiones[i]]).forEach(function (l) {
        items.push(l.tipo === 'logro'
          ? { texto: '[ÉXITO] ' + l.texto, clase: 'l-logro' }
          : { texto: '[FALLÓ]  ' + l.texto, clase: 'l-bloqueo' });
      });
      items.push({ texto: C.hacker.alias + ': ' + L.saludoAtaque(C.hacker.saludos, i, riesgo), clase: 'l-hacker' });
      const log = h('div', { class: 'terminal terminal--rojo', role: 'log', 'aria-live': 'off' });
      formulario.after(log);
      if (riesgo && CA.risaAlHackeo) A.risaMedia(); else A.glitch();
      fx.vibrar(riesgo ? [150, 60, 150] : [60]);
      revelarLineas(amb, log, items, T.hackLineaMs, function () {
        amb.timeout(function () { prepararAtaque(i); ronda(); }, 900);
      });
    }

    mostrar(h('section', { class: 'pantalla form-pantalla pregunta-juego', 'aria-label': 'Pregunta ' + (i + 1) },
      h('p', { class: 'hack-sim' }, 'SIMULACIÓN EDUCATIVA · nada real está pasando'),
      h('div', { class: 'form-progreso' },
        h('span', {}, 'DEFENSA · Pregunta ' + (i + 1) + ' de ' + total),
        h('div', { class: 'form-barra', 'aria-hidden': 'true' }, relleno)),
      i === 0 ? h('p', { class: 'consigna' }, C.hacker.consigna) : null,
      formulario));
  }

  // ====================================================== EL HACKEO

  /** La respuesta se envía… y el formulario se congela y se apaga como un monitor. */
  function reiniciar(amb) {
    const R = fx.efectosReducidos() ? CFG.reinicio.reducido : CFG.reinicio.completo;
    if (R.congelado === 0 && R.colapso === 0) { hack(); return; }
    const F = C.hacker.falla;
    const sub = h('span', { class: 'falla-sub' }, F.lineas[0]);
    const falla = h('div', { class: 'falla', 'aria-hidden': 'true' },
      h('div', { class: 'falla-caja' },
        h('span', { class: 'falla-icono' }, '⚠'),
        h('strong', {}, F.titulo),
        sub,
        h('span', { class: 'falla-giro' })));
    document.body.append(falla);
    amb.registrar(function () { falla.remove(); });

    // 1) Se congela: gris, tembloroso, con un aviso de error que va empeorando.
    escena.classList.add('congelado');
    A.glitch();
    fx.vibrar([60]);
    amb.timeout(function () { sub.textContent = F.lineas[1]; A.error(); }, Math.round(R.congelado * 0.35));
    amb.timeout(function () {
      sub.textContent = F.lineas[2];
      escena.classList.add('corrupto');
      A.glitch();
      fx.vibrar([40, 40, 40]);
    }, Math.round(R.congelado * 0.7));

    // 2) Se apaga como un monitor y 3) queda un instante a oscuras antes de reiniciar.
    amb.timeout(function () {
      falla.remove();
      escena.classList.remove('congelado', 'corrupto');
      document.body.dataset.modo = 'apagando';
      escena.style.setProperty('--colapso', R.colapso + 'ms');
      escena.classList.add('colapsando');
      A.apagado();
      amb.timeout(function () { hack(); }, R.colapso + R.negro);
    }, R.congelado);
  }

  /**
   * Pantalla del hackeo del formulario de inscripción. Tres fases dentro de la misma pantalla:
   * "boot" (arranque tipo BIOS), "codigo" (código corriendo) y "cara" (la calavera).
   */
  function hack() {
    const amb = nuevaPantalla('hack', 'hack');
    lluvia.iniciar('#ff3b4e');
    A.iniciarAmbiente('hack');
    const R = fx.efectosReducidos() ? CFG.reinicio.reducido : CFG.reinicio.completo;
    fx.emitir('hack-iniciado', { semilla: partida.semilla });

    const robadoFinal = 70;
    const boot = h('div', { class: 'terminal hack-boot f-boot', role: 'log', 'aria-live': 'off' });
    const codigo = h('div', { class: 'hack-codigo f-codigo', 'aria-hidden': 'true' });
    const progEtiqueta = h('span', {}, 'INYECTANDO CARGA');
    const progRelleno = h('span');
    const progPct = h('span', { class: 'robo-pct' }, '0%');
    const progreso = h('div', { class: 'hack-progreso f-codigo', 'aria-hidden': 'true' },
      progEtiqueta, h('div', { class: 'barra barra--roja' }, progRelleno), progPct);
    const saltar = h('button', {
      type: 'button', class: 'btn-saltar', hidden: '',
      onclick: function () { A.clic(); faseCara(); },
    }, 'Saltar ▸');
    const cal = h('div', { class: 'hack-cal f-cara' }, fx.clonarPlantilla('tpl-calavera'));
    const log = h('div', { class: 'terminal terminal--rojo f-cara', role: 'log', 'aria-live': 'off' });
    const relleno = h('span');
    const pct = h('span', { class: 'robo-pct' }, '0%');
    const cierre = h('p', { class: 'hack-cierre f-cara', hidden: '' }, C.hacker.cierre);
    const boton = h('button', {
      type: 'button', class: 'btn btn--peligro btn--grande f-cara', hidden: '', 'data-foco': '',
      onclick: function () { A.clic(); pregunta(0); },
    }, '☠ DETENER LA INTRUSIÓN');

    const nodo = h('section', { class: 'pantalla hack', 'data-fase': 'boot', 'aria-label': 'Hackeo iniciado' },
      h('p', { class: 'hack-sim' }, 'SIMULACIÓN EDUCATIVA · nada real está pasando'),
      boot,
      h('p', { class: 'hack-boot-pie f-boot' }, 'REINICIANDO…'),
      progreso,
      codigo,
      cal,
      h('h1', { class: 'hack-titulo glitch f-cara', 'data-texto': C.hacker.titulo, tabindex: '-1' }, C.hacker.titulo),
      h('p', { class: 'hack-ataque f-cara' }, C.hacker.registro.etiqueta),
      log,
      h('div', { class: 'robo f-cara' },
        h('span', { class: 'robo-etiqueta' }, 'DATOS ROBADOS'),
        h('div', { class: 'barra', 'aria-hidden': 'true' }, relleno), pct),
      cierre,
      boton,
      saltar);
    mostrar(nodo);
    anunciar('Hackeo iniciado. Simulación educativa.');

    let fase = 'boot';
    let revelado = null;

    function irA(nombre) { fase = nombre; nodo.dataset.fase = nombre; }

    // Fase 1 · arranque
    function faseBoot() {
      if (R.boot <= 0) { faseCodigo(); return; }
      A.bip();
      const lineasBoot = fx.efectosReducidos() ? C.hacker.arranque.slice(0, 5) : C.hacker.arranque;
      const items = lineasBoot.map(function (t) {
        return { texto: t, clase: /ALTERADO|root|FALL|NO VÁLIDA|DESACTIVADO|DAÑADO|CONTROL/.test(t) ? 'l-rojo' : '' };
      });
      revelarLineas(amb, boot, items, Math.max(70, Math.round(R.boot / items.length)), function () {
        amb.timeout(faseCodigo, 150);
      }, 'bip');
    }

    // Fase 2 · código ejecutándose (62 % del tiempo), "HACKEO INICIADO" a golpe y una pausa para que se lea
    function faseCodigo() {
      if (fase === 'cara') return;
      if (R.codigo <= 0) { faseCara(); return; }
      irA('codigo');
      const paso = 40;
      const cantidad = Math.max(8, Math.round((R.codigo * 0.62) / paso));
      const lineas = L.lineasCodigo(C.hacker.codigo, cantidad, partida.rng);
      let k = 0;
      function siguiente() {
        if (fase !== 'codigo') return;
        if (k >= lineas.length) { golpeTitulo(); return; }
        const t = lineas[k];
        codigo.append(h('div', { class: 'linea' + (/^\[!\]|ACCESO|FALL/.test(t) ? ' l-rojo' : (/\[OK\]|OK$/.test(t) ? ' l-ambar' : '')) }, t));
        if (k % 4 === 0 && CA.tecleo) A.tecleo();
        k++;
        const avance = Math.round((100 * k) / lineas.length);
        progRelleno.style.width = avance + '%';
        progPct.textContent = avance + '%';
        amb.timeout(siguiente, paso);
      }
      siguiente();
    }

    function golpeTitulo() {
      if (fase !== 'codigo') return;
      progEtiqueta.textContent = 'ACCESO TOTAL';
      codigo.append(h('div', { class: 'hack-codigo-titulo' }, C.hacker.titulo));
      A.glitch();
      A.error();
      fx.vibrar([120, 50, 120]);
      amb.timeout(faseCara, Math.max(300, Math.round(R.codigo * 0.38)));
    }

    // Fase 3 · la calavera irrumpe, se ríe y cuenta lo que logró
    function faseCara() {
      if (fase === 'cara') return;
      irA('cara');
      saltar.hidden = true;
      A.golpe();
      fx.vibrar([150, 60, 150]);
      if (CA.risaAlHackeo) {
        A.risa();
        cal.classList.add('riendo');
        amb.timeout(function () { cal.classList.remove('riendo'); }, RISA_LARGA_MS);
      }

      const items = [{ texto: '> acceso remoto iniciado ... OK', clase: 'l-norm' }];
      items.push({ texto: '[ÉXITO] ' + C.hacker.registro.exito, clase: 'l-logro' });
      items.push({ texto: '> cifrando archivos ...', clase: 'l-norm' });
      items.push({ texto: C.hacker.alias + ': ' + C.hacker.registro.saludo, clase: 'l-hacker' });

      amb.timeout(function () {
        const duracion = Math.max(1, Math.round(items.length * T.hackLineaMs));
        const t0 = performance.now();
        relleno.style.transitionDuration = duracion + 'ms';
        relleno.style.width = robadoFinal + '%';
        amb.intervalo(function () {
          const avance = Math.min(1, (performance.now() - t0) / duracion);
          pct.textContent = Math.round(robadoFinal * avance) + '%';
        }, 200);
        revelado = revelarLineas(amb, log, items, T.hackLineaMs, function () {
          pct.textContent = robadoFinal + '%';
          cierre.hidden = false;
          boton.hidden = false;
          boton.focus({ preventScroll: true });
          if (!CA.risaAlHackeo) A.error();
        });
      }, fx.efectosReducidos() ? 0 : T.hackEntradaMs);
    }

    // Un toque termina de mostrar el registro; el reinicio solo se salta con el botón "Saltar" (aparece tras unos segundos).
    nodo.addEventListener('click', function (e) {
      if (e.target === boton) return;
      if (fase === 'cara' && revelado) revelado.saltar();
    });
    if (R.boot > 0) amb.timeout(function () { if (fase !== 'cara') saltar.hidden = false; }, CFG.reinicio.saltarTrasMs);

    faseBoot();
  }

  // ------------------------------------------------------------------- rondas

  function pintarDefensas(contenedor, vidas, max) {
    let t = '';
    for (let i = 0; i < max; i++) t += i < vidas ? '■ ' : '□ ';
    contenedor.textContent = t.trim();
    contenedor.setAttribute('aria-label', 'Defensas: ' + vidas + ' de ' + max);
  }

  /** Una ronda de minijuego dentro del ataque actual (partida.ataque). */
  function ronda(idForzado) {
    const amb = nuevaPantalla('ronda', 'hack');
    lluvia.iniciar('#ff3b4e');
    const ataque = partida.ataque;
    const plan = ataque.plan;
    const totalAtaques = partida.escenarios.length;
    const id = idForzado || partida.cola.siguiente();
    const def = RN.minijuegos.def[id];
    const tiempoTotal = Math.round(plan.tiempoSeg * def.tiempoFactor);
    const numero = ataque.ganadas + 1;

    const defensas = h('span', { class: 'hud-defensas', role: 'img' });
    const intrusionRelleno = h('span');
    const intrusionPct = h('span', { class: 'hud-pct' });
    const relojRelleno = h('span');
    const relojTexto = h('span', { class: 'hud-seg' }, tiempoTotal + ' s');
    const zona = h('div', { class: 'zona-juego' });
    const banner = h('div', { class: 'banner', hidden: '', role: 'status' });

    function actualizarHud() {
      pintarDefensas(defensas, partida.vidas, CFG.minijuegos.vidasBase);
      const intrusion = L.calcularIntrusion(ataque.ganadas, plan.rondas, ataque.fallos, CFG);
      intrusionRelleno.style.width = intrusion + '%';
      intrusionPct.textContent = intrusion + '%';
    }

    const empezar = h('button', { type: 'button', class: 'btn btn--peligro', 'data-foco': '', onclick: function () { arrancar(); } }, 'EMPEZAR');
    const presentacion = h('div', { class: 'presentacion' },
      h('p', { class: 'etiqueta' }, 'ATAQUE ' + (ataque.indice + 1) + ' DE ' + totalAtaques + ' · RONDA ' + numero + ' DE ' + plan.rondas),
      h('h2', { class: 'mini-titulo' }, def.titulo),
      h('p', { class: 'mini-instruccion' }, def.instruccion),
      empezar);

    mostrar(h('section', { class: 'pantalla ronda', 'aria-label': 'Ataque ' + (ataque.indice + 1) + ', ronda ' + numero + ': ' + def.titulo },
      h('div', { class: 'hud' },
        h('div', { class: 'hud-fila' },
          h('span', { class: 'hud-etiqueta' }, 'DEFENSAS'), defensas,
          h('span', { class: 'hud-ronda' }, 'ATAQUE ' + (ataque.indice + 1) + '/' + totalAtaques)),
        h('div', { class: 'hud-fila' },
          h('span', { class: 'hud-etiqueta' }, 'INTRUSIÓN'),
          h('div', { class: 'barra barra--roja', 'aria-hidden': 'true' }, intrusionRelleno), intrusionPct),
        h('div', { class: 'hud-fila' },
          h('span', { class: 'hud-etiqueta' }, 'TIEMPO'),
          h('div', { class: 'barra', 'aria-hidden': 'true' }, relojRelleno), relojTexto)),
      presentacion,
      h('div', { class: 'mini-cuerpo' },
        h('h2', { class: 'mini-titulo mini-titulo--chico' }, def.titulo), zona),
      banner));
    actualizarHud();
    relojRelleno.style.width = '100%';

    let empezado = false;
    let cerrada = false;
    let pausado = true;
    let restante = tiempoTotal;
    let ultimoTic = -1;
    let instancia = null;
    const ambJuego = fx.crearAmbito();
    amb.registrar(function () { ambJuego.limpiar(); });
    const reloj = { pausar: function () { pausado = true; }, reanudar: function () { pausado = false; } };

    function terminar(ok, detalle) {
      if (cerrada) return;
      cerrada = true;
      ambJuego.limpiar();
      const puntos = ok ? L.puntuarRonda(CFG, restante, tiempoTotal) : 0;
      partida.rondas.push({ id: id, ok: ok, puntos: puntos });
      if (ok) ataque.ganadas++;
      else { ataque.fallos++; partida.vidas--; }
      actualizarHud();

      banner.hidden = false;
      banner.className = 'banner ' + (ok ? 'banner--ok' : 'banner--mal');
      banner.replaceChildren(
        h('strong', {}, ok ? '✔ INTRUSO BLOQUEADO' : '✖ DEFENSA CAÍDA'),
        detalle ? h('span', {}, detalle) : null);
      anunciar(ok ? 'Intruso bloqueado.' : 'Defensa caída. ' + (detalle || ''));
      if (ok) A.exito();
      else {
        A.error();
        if (CA.risitaAlFallarRonda) amb.timeout(function () { A.risita(); }, 300);
        fx.vibrar([200]);
      }

      amb.timeout(function () {
        if (partida.vidas <= 0) { resultado('caida'); return; }
        if (ataque.ganadas < plan.rondas) { ronda(); return; }
        partida.neutralizados++;
        if (partida.neutralizados >= totalAtaques) resultado(L.resultadoFinal(partida.neutralizados, totalAtaques, partida.vidas));
        else restablecer(ataque.indice + 1);
      }, ok ? T.bannerRondaMs : T.bannerRondaMs + 600);
    }

    function arrancar() {
      if (empezado) return;
      empezado = true;
      presentacion.remove();
      const ctx = {
        rng: partida.rng,
        dificultad: plan.dificultad,
        ambito: ambJuego,
        contenido: C,
        logica: L,
        audio: A,
        reloj: reloj,
        config: CFG,
        terminar: terminar,
      };
      pausado = false;
      instancia = def.iniciar(zona, ctx) || null;
    }

    amb.timeout(arrancar, T.presentacionRondaMs);
    amb.cuadros(function (dt) {
      if (cerrada) return false;
      if (!empezado || pausado) return true;
      restante -= dt;
      if (restante <= 0) {
        restante = 0;
        relojRelleno.style.width = '0%';
        relojTexto.textContent = '0 s';
        if (instancia && instancia.alExpirar) instancia.alExpirar();
        terminar(false, 'Se acabó el tiempo.');
        return false;
      }
      const urgente = restante < tiempoTotal * 0.25;
      relojRelleno.style.width = (100 * restante / tiempoTotal).toFixed(1) + '%';
      relojRelleno.className = urgente ? 'urgente' : '';
      relojTexto.textContent = Math.ceil(restante) + ' s';
      // Tic-tac una vez por segundo en el último cuarto del tiempo.
      if (urgente && CA.tictac && Math.ceil(restante) !== ultimoTic) {
        ultimoTic = Math.ceil(restante);
        A.tictac();
      }
      return true;
    });
  }

  /** Pausa en terminal oscura ("amenaza neutralizada") antes de volver al formulario. */
  function restablecer(siguiente) {
    const amb = nuevaPantalla('restablecer', 'hack');
    lluvia.detener();
    A.detenerAmbiente();
    A.bien();
    const log = h('div', { class: 'terminal', role: 'log' });
    mostrar(h('section', { class: 'pantalla restablecer', 'aria-label': 'Sistema restablecido' },
      h('p', { class: 'etiqueta' }, 'SISTEMA'), log));
    const items = C.hacker.restablecer.map(function (t) { return { texto: t, clase: 'l-bloqueo' }; });
    revelarLineas(amb, log, items, Math.max(80, Math.round(T.restablecerMs / items.length)), function () {
      amb.timeout(function () { pregunta(siguiente); }, 350);
    }, 'bip');
  }

  // ---------------------------------------------------------------- resultado

  function resultado(tipo) {
    const evitado = tipo === 'evitado';
    nuevaPantalla('resultado', evitado ? 'ok' : 'caida');
    A.detenerAmbiente();
    lluvia.iniciar(evitado ? '#35ff7a' : '#ff3b4e');
    if (evitado) A.exito();
    else {
      A.fracaso();
      if (CA.risaAlCaer) ambito.timeout(function () { A.risa(); }, 900);
      fx.vibrar([160, 80, 160]);
    }
    fx.emitir('partida-terminada', { resultado: tipo });

    const exposicion = L.contarExposicion(partida.decisiones);
    const msg = C.mensajes[tipo][L.variantePorExposicion(exposicion)];
    const puntaje = L.calcularPuntaje(CFG, partida.decisiones, partida.rondas, partida.vidas, evitado);
    const rango = L.rangoPorPuntaje(CFG, puntaje);
    const repaso = L.armarRepaso(partida.decisiones);
    const fallados = partida.decisiones.filter(function (d) { return d.riesgo; }).map(function (d) { return d.escenario.id; });
    const consejos = L.elegirConsejos(C.consejos, fallados, 3);
    const totalAtaques = partida.escenarios.length;

    const stats = h('dl', { class: 'res-stats' },
      h('div', {}, h('dt', {}, 'PUNTAJE'), h('dd', {}, String(puntaje))),
      h('div', {}, h('dt', {}, 'RANGO'), h('dd', {}, rango)),
      h('div', {}, h('dt', {}, 'ATAQUES FRENADOS'), h('dd', {}, partida.neutralizados + '/' + totalAtaques)),
      h('div', {}, h('dt', {}, 'DEFENSAS'), h('dd', {}, partida.vidas + '/' + CFG.minijuegos.vidasBase)));

    const secciones = [];
    // La lección principal: el señuelo era el propio formulario de inscripción.
    secciones.push(h('section', { class: 'panel repaso repaso--mal' },
      h('h2', {}, '🎣 ' + C.mensajes.senuelo.titulo),
      h('ul', {}, C.mensajes.senuelo.items.map(function (t) { return h('li', {}, h('span', {}, t)); }))));
    if (repaso.bien.length) {
      secciones.push(h('section', { class: 'panel repaso repaso--bien' },
        h('h2', {}, '✔ LO QUE HICISTE BIEN'),
        h('ul', {}, repaso.bien.map(function (b) {
          return h('li', {}, h('strong', {}, b.titulo), h('span', {}, b.leccion));
        }))));
    }
    if (repaso.mal.length) {
      secciones.push(h('section', { class: 'panel repaso repaso--mal' },
        h('h2', {}, evitado ? '⚠ LO QUE ABRIÓ PUERTAS' : '⚠ ASÍ ENTRÓ EL ATACANTE'),
        h('ul', {}, repaso.mal.map(function (m) {
          return h('li', {}, h('strong', {}, m.titulo),
            h('span', { class: 'consecuencia' }, 'Habría pasado: ' + m.consecuencia),
            h('span', {}, m.leccion));
        }))));
    }
    secciones.push(h('section', { class: 'panel consejos' },
      h('h2', {}, 'LLÉVATE ESTO'),
      h('ol', {}, consejos.map(function (c) { return h('li', {}, conCanal(c.texto)); }))));

    mostrar(h('section', { class: 'pantalla resultado resultado--' + (evitado ? 'ok' : 'caida'), 'aria-label': msg.titulo },
      h('div', { class: 'res-icono' }, fx.clonarPlantilla(evitado ? 'tpl-escudo' : 'tpl-calavera')),
      h('h1', { class: 'res-titulo' + (evitado ? '' : ' glitch'), 'data-texto': msg.titulo, tabindex: '-1', 'data-foco': '' }, msg.titulo),
      h('p', { class: 'res-sub' }, msg.subtitulo),
      h('p', { class: 'res-cuerpo' }, conCanal(msg.cuerpo)),
      stats,
      secciones,
      h('p', { class: 'res-cierre' }, conCanal(msg.cierre)),
      h('p', { class: 'res-reveal' }, 'Esto era el juego «' + CFG.titulo + '» · ' + CFG.subtitulo),
      partida.registro ? h('p', { class: 'res-privacidad' }, partida.registro.guardado
        ? 'Guardamos tu nombre y área solo para contar quiénes participaron. Nada más.'
        : 'No se guardó ningún dato tuyo.') : null,
      h('button', {
        type: 'button', class: 'btn btn--grande',
        onclick: function () { A.activar(); A.clic(); nuevaPartida(); pregunta(0); },
      }, 'JUGAR DE NUEVO')));
    anunciar(msg.titulo + '. ' + msg.subtitulo + '.');
  }

  RN.pantallas = {
    iniciarModulo: iniciarModulo,
    nuevaPartida: nuevaPartida,
    decidirAutomatico: decidirAutomatico,
    simularFinal: simularFinal,
    prepararAtaque: prepararAtaque,
    partida: function () { return partida; },
    salir: salir,
    intro: intro,
    pregunta: pregunta,
    hack: hack,
    ronda: ronda,
    restablecer: restablecer,
    resultado: resultado,
  };
})();
