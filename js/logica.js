/**
 * Reglas puras del juego: sin DOM, sin tiempo real, sin azar propio (el generador
 * aleatorio se inyecta). Todo lo que aquí se calcula tiene prueba en tests/unit.
 * Se carga como script clásico (window.RN_LOGICA) y como módulo CommonJS en las pruebas.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.RN_LOGICA = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /** Limita un número al rango [min, max]. */
  function acotar(n, min, max) {
    return Math.min(max, Math.max(min, n));
  }

  // ---------------------------------------------------------------- azar

  /**
   * Generador pseudoaleatorio determinista (mulberry32).
   * @param {number} semilla entero cualquiera
   * @returns {function(): number} devuelve un número en [0, 1)
   */
  function crearRng(semilla) {
    let a = (semilla >>> 0) || 0x9e3779b9;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /** Copia barajada de la lista (Fisher-Yates). No modifica la original. */
  function barajar(lista, rng) {
    const copia = lista.slice();
    for (let i = copia.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = copia[i];
      copia[i] = copia[j];
      copia[j] = tmp;
    }
    return copia;
  }

  /** Elige n elementos distintos al azar (o todos, si hay menos de n). */
  function elegir(lista, n, rng) {
    return barajar(lista, rng).slice(0, Math.max(0, n));
  }

  /**
   * Cola infinita de minijuegos: recorre el banco barajado y vuelve a barajar al
   * agotarlo, evitando repetir el mismo minijuego dos veces seguidas.
   * @param {string[]} ids
   * @param {function(): number} rng
   * @returns {{siguiente: function(): string}}
   */
  function crearColaMinijuegos(ids, rng) {
    let pendientes = [];
    let ultimo = null;
    return {
      siguiente() {
        if (pendientes.length === 0) {
          pendientes = barajar(ids, rng);
          if (ids.length > 1 && pendientes[0] === ultimo) {
            pendientes.push(pendientes.shift());
          }
        }
        ultimo = pendientes.shift();
        return ultimo;
      },
    };
  }

  // ---------------------------------------------------- decisiones y dificultad

  /**
   * Cuenta las decisiones inseguras tomadas.
   * @param {{riesgo: boolean}[]} decisiones
   */
  function contarExposicion(decisiones) {
    return decisiones.filter(function (d) { return d.riesgo; }).length;
  }

  /**
   * Plan de UN ataque (cada respuesta del formulario dispara uno). Una respuesta insegura da un
   * ataque más duro: una ronda más, menos tiempo y minijuegos más difíciles. Además la dificultad
   * sube un poco con cada ataque que pasa.
   * @param {number} indice  0 = primer ataque
   * @param {boolean} riesgo si la respuesta que lo causó fue insegura
   * @param {object} cfg RN_CONFIG
   * @returns {{rondas:number, tiempoSeg:number, dificultad:number}}
   */
  function planAtaque(indice, riesgo, cfg) {
    const m = cfg.minijuegos;
    const rondas = riesgo ? m.rondasSiRiesgo : m.rondasBase;
    const tiempoSeg = Math.max(m.tiempoMinimoSeg, m.tiempoBaseSeg * (1 - (riesgo ? m.reduccionTiempoSiRiesgo : 0)));
    const dificultad = acotar(m.dificultadBase + m.dificultadPorAtaque * indice + (riesgo ? m.dificultadSiRiesgo : 0), 0, 1);
    return { rondas: rondas, tiempoSeg: tiempoSeg, dificultad: dificultad };
  }

  /**
   * Porcentaje de intrusión que se muestra: 100 al empezar, baja con cada ronda
   * ganada y sube un poco con cada ronda perdida.
   */
  function calcularIntrusion(ganadas, total, fallos, cfg) {
    const base = 100 - Math.round((100 * ganadas) / Math.max(1, total));
    const subida = fallos * cfg.minijuegos.penalizacionIntrusionPct;
    return acotar(base + (ganadas >= total ? 0 : subida), 0, 100);
  }

  // ---------------------------------------------------------------- resultado

  /**
   * Resultado de la partida: se evita si se neutralizaron todos los ataques y quedan defensas.
   * @param {number} ataquesNeutralizados
   * @param {number} ataquesTotales
   * @param {number} vidasRestantes
   * @returns {'evitado'|'caida'}
   */
  function resultadoFinal(ataquesNeutralizados, ataquesTotales, vidasRestantes) {
    return ataquesNeutralizados >= ataquesTotales && vidasRestantes > 0 ? 'evitado' : 'caida';
  }

  /** Puntos de una ronda ganada (base + bono por tiempo sobrante). */
  function puntuarRonda(cfg, tiempoRestanteSeg, tiempoTotalSeg) {
    const fraccion = tiempoTotalSeg > 0 ? acotar(tiempoRestanteSeg / tiempoTotalSeg, 0, 1) : 0;
    return cfg.puntos.minijuego + Math.round(cfg.puntos.bonoTiempoMax * fraccion);
  }

  /**
   * Puntaje total de la partida.
   * @param {object} cfg RN_CONFIG
   * @param {{riesgo:boolean}[]} decisiones
   * @param {{ok:boolean, puntos:number}[]} rondas rondas jugadas (ganadas y perdidas)
   * @param {number} vidasRestantes
   * @param {boolean} evitado
   */
  function calcularPuntaje(cfg, decisiones, rondas, vidasRestantes, evitado) {
    const p = cfg.puntos;
    const seguras = decisiones.length - contarExposicion(decisiones);
    let total = seguras * p.decisionSegura;
    rondas.forEach(function (r) { if (r.ok) total += r.puntos; });
    if (evitado) {
      total += vidasRestantes * p.porVidaRestante;
      if (contarExposicion(decisiones) === 0) total += p.bonoSinExposicion;
    }
    return total;
  }

  /** Nombre del rango alcanzado por un puntaje. */
  function rangoPorPuntaje(cfg, puntos) {
    let nombre = cfg.rangos[0].nombre;
    cfg.rangos.forEach(function (r) { if (puntos >= r.desde) nombre = r.nombre; });
    return nombre;
  }

  /** Mayor puntaje posible con esta configuración (para pruebas y para la UI). */
  function puntajeMaximo(cfg) {
    const p = cfg.puntos;
    const m = cfg.minijuegos;
    // Mejor caso: todas las respuestas seguras (1 ronda por ataque), todo el tiempo sobrante y ninguna defensa perdida.
    return cfg.escenariosPorPartida * (p.decisionSegura + m.rondasBase * (p.minijuego + p.bonoTiempoMax)) +
      m.vidasBase * p.porVidaRestante + p.bonoSinExposicion;
  }

  // ------------------------------------------------ textos según las decisiones

  /**
   * Frase del atacante al iniciar un ataque: depende de si la respuesta fue insegura y de qué ataque es.
   * @param {{riesgo:string[], seguro:string[]}} saludos
   * @param {number} indice
   * @param {boolean} riesgo
   */
  function saludoAtaque(saludos, indice, riesgo) {
    const lista = riesgo ? saludos.riesgo : saludos.seguro;
    return lista[Math.min(indice, lista.length - 1)];
  }

  /**
   * Líneas de "código ejecutándose" para la secuencia de reinicio. Las plantillas llevan marcadores
   * {hex} (4 hex), {ip} (10.x.x.x) y {n} (número de 2-4 cifras) que se rellenan con el generador.
   * @param {string[]} plantillas
   * @param {number} cantidad
   * @param {function(): number} rng
   * @returns {string[]}
   */
  function lineasCodigo(plantillas, cantidad, rng) {
    const hex = function () {
      let t = '';
      for (let i = 0; i < 4; i++) t += Math.floor(rng() * 16).toString(16);
      return t;
    };
    const salida = [];
    for (let i = 0; i < cantidad; i++) {
      const plantilla = plantillas[Math.floor(rng() * plantillas.length)];
      salida.push(plantilla
        .replace(/\{hex\}/g, hex)
        .replace(/\{ip\}/g, function () { return '10.' + Math.floor(rng() * 255) + '.' + Math.floor(rng() * 255) + '.' + (1 + Math.floor(rng() * 253)); })
        .replace(/\{n\}/g, function () { return String(10 + Math.floor(rng() * 9990)); }));
    }
    return salida;
  }

  /**
   * Líneas del "registro del atacante" para la pantalla de hackeo.
   * Una decisión insegura da una línea de éxito del atacante; una segura, de intento fallido.
   * @param {{escenario:{hackExito:string, hackFallo:string}, riesgo:boolean}[]} decisiones
   * @returns {{texto:string, tipo:'logro'|'bloqueo'}[]}
   */
  function lineasHack(decisiones) {
    return decisiones.map(function (d) {
      return d.riesgo
        ? { texto: d.escenario.hackExito, tipo: 'logro' }
        : { texto: d.escenario.hackFallo, tipo: 'bloqueo' };
    });
  }

  /**
   * Repaso final: separa lo que se hizo bien de lo que habría que cambiar.
   * @returns {{bien:{titulo:string, leccion:string}[], mal:{titulo:string, leccion:string, consecuencia:string}[]}}
   */
  function armarRepaso(decisiones) {
    const repaso = { bien: [], mal: [] };
    decisiones.forEach(function (d) {
      if (d.riesgo) {
        repaso.mal.push({ titulo: d.escenario.titulo, leccion: d.opcion.leccion, consecuencia: d.escenario.hackExito });
      } else {
        repaso.bien.push({ titulo: d.escenario.titulo, leccion: d.opcion.leccion });
      }
    });
    return repaso;
  }

  /**
   * Variante del mensaje final según cuántas decisiones inseguras hubo.
   * @returns {'perfecto'|'normal'|'dificil'}
   */
  function variantePorExposicion(exposicion) {
    if (exposicion === 0) return 'perfecto';
    if (exposicion >= 2) return 'dificil';
    return 'normal';
  }

  /**
   * Elige hasta n consejos: primero los de los temas donde se falló, luego los generales.
   * @param {{id:string, tema:string, texto:string}[]} consejos
   * @param {string[]} temasFallados ids de escenarios con decisión insegura
   */
  function elegirConsejos(consejos, temasFallados, n) {
    const propios = consejos.filter(function (c) { return temasFallados.indexOf(c.tema) !== -1; });
    const generales = consejos.filter(function (c) { return c.tema === 'general'; });
    return propios.concat(generales).slice(0, n);
  }

  /**
   * Inserta el canal de reporte en un texto. "a {canal}" se contrae si el canal empieza con
   * "el " ("a el área" → "al área"); el resto de usos se reemplazan tal cual.
   * @param {string} texto  puede contener {canal}
   * @param {string} canal  p. ej. "el área de Seguridad de la Información"
   */
  function insertarCanal(texto, canal) {
    const contraido = /^el /i.test(canal) ? 'al ' + canal.slice(3) : 'a ' + canal;
    return String(texto).replace(/\ba \{canal\}/g, contraido).split('{canal}').join(canal);
  }

  // ------------------------------------------------------------ minijuegos

  /** Código numérico de verificación (MFA). */
  function generarCodigo(rng, largo) {
    let s = '';
    for (let i = 0; i < largo; i++) s += String(Math.floor(rng() * 10));
    return s;
  }

  /** Largo del código MFA según la dificultad (0..1). */
  function largoCodigo(dificultad) {
    return dificultad >= 0.6 ? 5 : 4;
  }

  const EXT_PELIGROSAS = ['exe', 'scr', 'bat', 'cmd', 'js', 'vbs', 'ps1', 'msi', 'jar', 'com', 'lnk', 'docm', 'xlsm', 'pptm'];

  /**
   * ¿El nombre de archivo parece peligroso? (ejecutable, macro o doble extensión)
   * @param {string} nombre
   */
  function esArchivoSospechoso(nombre) {
    const partes = String(nombre).toLowerCase().split('.');
    if (partes.length < 2) return false;
    return EXT_PELIGROSAS.indexOf(partes[partes.length - 1]) !== -1;
  }

  /**
   * Evalúa una contraseña armada con piezas.
   * Fuerte = 3+ palabras, 1+ número, 1+ símbolo y ninguna pieza "trampa" (datos predecibles).
   * @param {{texto:string, tipo:'palabra'|'numero'|'simbolo'|'trampa'}[]} piezas
   * @returns {{texto:string, fuerza:number, palabras:number, numeros:number, simbolos:number, trampas:number, ok:boolean}}
   */
  function evaluarClave(piezas) {
    const cuenta = { palabra: 0, numero: 0, simbolo: 0, trampa: 0 };
    let texto = '';
    piezas.forEach(function (p) {
      cuenta[p.tipo] = (cuenta[p.tipo] || 0) + 1;
      texto += p.texto;
    });
    let fuerza = cuenta.palabra * 22 + cuenta.numero * 8 + cuenta.simbolo * 10 + (texto.length >= 14 ? 10 : 0);
    if (cuenta.trampa > 0) fuerza -= 40;
    fuerza = acotar(fuerza, 0, 100);
    const ok = cuenta.trampa === 0 && cuenta.palabra >= 3 && cuenta.numero >= 1 && cuenta.simbolo >= 1;
    return {
      texto: texto, fuerza: fuerza, palabras: cuenta.palabra, numeros: cuenta.numero,
      simbolos: cuenta.simbolo, trampas: cuenta.trampa, ok: ok,
    };
  }

  /** Etiqueta de la barra de fuerza. */
  function etiquetaFuerza(fuerza) {
    if (fuerza >= 80) return 'FUERTE';
    if (fuerza >= 45) return 'MEDIA';
    return 'DÉBIL';
  }

  /**
   * Zona objetivo (0..1) de la barra de sincronía; más estrecha a mayor dificultad.
   * @returns {{inicio:number, fin:number}}
   */
  function zonaSincronia(dificultad, rng) {
    const ancho = 0.34 - 0.14 * acotar(dificultad, 0, 1);
    const inicio = 0.1 + rng() * (0.8 - ancho);
    return { inicio: inicio, fin: inicio + ancho };
  }

  /** ¿La posición (0..1) del marcador cae dentro de la zona? */
  function aciertoSincronia(pos, zona) {
    return pos >= zona.inicio && pos <= zona.fin;
  }

  /**
   * Juzga un toque en la barra de sincronía. Lo que el jugador ve va atrasado respecto al reloj (pantalla + dedo),
   * así que se evalúa donde estaba el marcador `latenciaSeg` ANTES del toque, con una pequeña holgura (`margen`).
   * @param {number} tSeg Segundos desde que empezó el juego, medidos en el instante del toque.
   * @returns {{pos:number, acierto:boolean}} `pos` es la posición que se juzgó (para mostrarla al jugador).
   */
  function evaluarToqueSincronia(tSeg, periodoSeg, zona, latenciaSeg, margen) {
    const pos = posicionOscilante(Math.max(0, tSeg - latenciaSeg), periodoSeg);
    return { pos: pos, acierto: pos >= zona.inicio - margen && pos <= zona.fin + margen };
  }

  /**
   * Valida lo escrito en el formulario de inscripción (misma regla que el servidor, tools/registros.mjs).
   * @returns {{ok:true, nombre:string, area:string} | {ok:false, error:string, campo:'nombre'|'area'}}
   */
  function validarInscripcion(nombre, area) {
    const limpiar = function (t) { return String(t == null ? '' : t).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim(); };
    const n = limpiar(nombre);
    const a = limpiar(area);
    if (n.length < 3) return { ok: false, campo: 'nombre', error: 'Escribe tu nombre completo (mínimo 3 letras).' };
    if (n.length > 80) return { ok: false, campo: 'nombre', error: 'El nombre es demasiado largo (máximo 80 letras).' };
    if (a.length < 2) return { ok: false, campo: 'area', error: 'Escribe tu dependencia o área.' };
    if (a.length > 80) return { ok: false, campo: 'area', error: 'El área es demasiado larga (máximo 80 letras).' };
    return { ok: true, nombre: n, area: a };
  }

  /** Posición 0..1 de un marcador que va y viene (onda triangular). */
  function posicionOscilante(tSeg, periodoSeg) {
    const f = (tSeg / periodoSeg) % 1;
    return f < 0.5 ? f * 2 : 2 - f * 2;
  }

  return {
    acotar: acotar,
    crearRng: crearRng,
    barajar: barajar,
    elegir: elegir,
    crearColaMinijuegos: crearColaMinijuegos,
    contarExposicion: contarExposicion,
    planAtaque: planAtaque,
    calcularIntrusion: calcularIntrusion,
    resultadoFinal: resultadoFinal,
    puntuarRonda: puntuarRonda,
    calcularPuntaje: calcularPuntaje,
    rangoPorPuntaje: rangoPorPuntaje,
    puntajeMaximo: puntajeMaximo,
    lineasHack: lineasHack,
    saludoAtaque: saludoAtaque,
    lineasCodigo: lineasCodigo,
    armarRepaso: armarRepaso,
    variantePorExposicion: variantePorExposicion,
    elegirConsejos: elegirConsejos,
    insertarCanal: insertarCanal,
    generarCodigo: generarCodigo,
    largoCodigo: largoCodigo,
    esArchivoSospechoso: esArchivoSospechoso,
    evaluarClave: evaluarClave,
    etiquetaFuerza: etiquetaFuerza,
    zonaSincronia: zonaSincronia,
    aciertoSincronia: aciertoSincronia,
    evaluarToqueSincronia: evaluarToqueSincronia,
    validarInscripcion: validarInscripcion,
    posicionOscilante: posicionOscilante,
  };
});
