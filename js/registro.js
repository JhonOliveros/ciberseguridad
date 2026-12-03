/**
 * Registro de participantes: es el ÚNICO archivo que habla con un servidor, y solo con el de la propia página
 * (rutas relativas "registro/estado" y "registro"; la CSP lo limita a connect-src 'self').
 * Si no hay servidor que guarde (página estática, file://), el juego funciona igual y avisa que no se guarda nada.
 */
(function () {
  'use strict';

  const RN = (window.RN = window.RN || {});
  let consulta = null;

  /** fetch con tope de tiempo: un servidor lento nunca debe dejar al jugador esperando. */
  function pedir(url, opciones, ms) {
    const ctl = new AbortController();
    const t = setTimeout(function () { ctl.abort(); }, ms);
    return fetch(url, Object.assign({ cache: 'no-store', signal: ctl.signal }, opciones)).finally(function () { clearTimeout(t); });
  }

  /**
   * ¿Hay un servidor que guarde los registros? Se consulta una sola vez.
   * @returns {Promise<boolean>}
   */
  function disponible() {
    if (!consulta) {
      // Abierto como archivo (file://) no hay servidor: ni se intenta (el navegador lo bloquea y ensuciaría la consola).
      if (!/^https?:$/.test(window.location.protocol)) return (consulta = Promise.resolve(false));
      consulta = pedir('registro/estado', {}, 3000)
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) { return !!(j && j.guardar === true); })
        .catch(function () { return false; });
    }
    return consulta;
  }

  /**
   * Guarda el registro en el servidor. Nunca rechaza: devuelve true/false.
   * @param {{nombre:string, area:string}} datos
   * @returns {Promise<boolean>}
   */
  function guardar(datos) {
    return pedir('registro', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nombre: datos.nombre, area: datos.area, acepto: true }),
    }, 5000).then(function (r) { return r.ok; }).catch(function () { return false; });
  }

  RN.registro = { disponible: disponible, guardar: guardar };
})();
