/**
 * Arranque: preferencias (sonido, efectos reducidos), botones de la barra del sistema y
 * entrada al juego. Para QA hay atajos por la URL (ver tools/ y production/qa/):
 *   ?ir=intro|pregunta|hack|restablecer|ronda|ok|caida
 *   &semilla=N  (azar fijo)   &exp=0..3 (respuestas inseguras simuladas)   &n=0..2 (pregunta / ataque; ir=hack es el hackeo del formulario de inscripción)   &mini=<id> (minijuego)
 */
(function () {
  'use strict';

  const RN = window.RN;
  const fx = RN.fx;
  const A = RN.audio;
  const P = RN.pantallas;

  const btnSonido = document.getElementById('btn-sonido');
  const btnEfectos = document.getElementById('btn-efectos');
  const btnSalir = document.getElementById('btn-salir');

  function pintarBoton(boton, nombre, activo) {
    boton.textContent = nombre + ': ' + (activo ? 'SÍ' : 'NO');
    boton.setAttribute('aria-pressed', activo ? 'true' : 'false');
  }

  function aplicarSonido(activo, guardar) {
    A.silenciar(!activo);
    pintarBoton(btnSonido, 'Sonido', activo);
    if (guardar) fx.prefs.guardar('sonido', activo ? 'si' : 'no');
  }

  function aplicarEfectos(activos, guardar) {
    document.documentElement.classList.toggle('reducido', !activos);
    pintarBoton(btnEfectos, 'Efectos', activos);
    if (guardar) fx.prefs.guardar('efectos', activos ? 'normales' : 'reducidos');
  }

  function iniciar() {
    // Preferencias: lo guardado manda; si no hay nada, se respeta "reducir movimiento" del sistema.
    const sistemaReduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const guardado = fx.prefs.leer('efectos', null);
    const efectosActivos = guardado === null ? !sistemaReduce : guardado === 'normales';
    aplicarEfectos(efectosActivos, false);
    aplicarSonido(fx.prefs.leer('sonido', 'si') === 'si', false);

    btnSonido.addEventListener('click', function () {
      A.activar();
      aplicarSonido(btnSonido.getAttribute('aria-pressed') !== 'true', true);
    });
    btnEfectos.addEventListener('click', function () {
      aplicarEfectos(btnEfectos.getAttribute('aria-pressed') !== 'true', true);
    });
    btnSalir.addEventListener('click', function () { P.salir(); });

    // Un juego en segundo plano no debe seguir sonando.
    document.addEventListener('visibilitychange', function () { A.pausar(document.hidden); });
    window.addEventListener('pagehide', function () { A.detenerAmbiente(); });

    P.iniciarModulo();
    if (!entrarPorAtajo()) P.intro();
  }

  /** Atajos de QA por URL. Devuelve true si entró por uno. */
  function entrarPorAtajo() {
    let q;
    try { q = new URLSearchParams(window.location.search); } catch (e) { return false; }
    const ir = q.get('ir');
    if (!ir) return false;
    const semilla = q.get('semilla') === null ? undefined : Number(q.get('semilla'));
    const exp = Number(q.get('exp') || 0);
    const n = Number(q.get('n') || 0);
    P.nuevaPartida(semilla);
    switch (ir) {
      case 'intro': P.intro(); break;
      case 'pregunta': P.pregunta(n); break;
      case 'hack': P.hack(); break;
      case 'restablecer': P.restablecer(n); break;
      case 'ronda': P.decidirAutomatico(exp); P.prepararAtaque(n); P.ronda(q.get('mini') || undefined); break;
      case 'ok': P.decidirAutomatico(exp); P.simularFinal('evitado'); break;
      case 'caida': P.decidirAutomatico(exp); P.simularFinal('caida'); break;
      default: return false;
    }
    return true;
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})();
