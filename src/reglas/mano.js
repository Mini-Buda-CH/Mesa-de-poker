// La partida completa. Funciones puras: el monitor es el único que las aplica.

import { barajar } from '../mazo/barajar.js';
import { BARAJA, BARAJA_CORTA } from '../mazo/cartas.js';
import { mejorMano, mejorBaja, comparar } from './evaluar.js';
import { apostar, ponerCiega, calleCerrada, debeActuar, limites, tamanoFijo } from './apuestas.js';
import { formarBotes, repartir } from './botes.js';
import { CONFIG, OPCIONES, ESTRUCTURA_TIPICA, PRIVADAS, NIVELES, NIVEL_ANTE, MIN_JUGADORES, MAX_JUGADORES, TIEMPOS } from './config.js';

const COLORES = ['verde', 'cielo', 'naranja', 'rojo', 'rosa', 'lila', 'amarillo', 'blanco', 'turquesa', 'coral'];

const ACCIONES_MANO = ['pasar', 'igualar', 'subir', 'retirarse'];

const SIGUIENTE_CALLE = {
  preflop: 'flop',
  flop: 'turn',
  turn: 'river',
};

const CARTAS_CALLE = {
  flop: 3,
  turn: 1,
  river: 1,
};

// Un jugador sin señal tiene poco tiempo para no frenar la mesa
const TIEMPO_SIN_SENAL = 3;

// Textos de error que ve el jugador
export const ERRORES = {
  llena: `La mesa está llena: máximo ${MAX_JUGADORES} jugadores`,
  empezada: 'La partida ya empezó. Espera la siguiente',
  pocos: `Se necesitan al menos ${MIN_JUGADORES} jugadores`,
  fase: 'Eso no se puede hacer ahora',
  turno: 'No es tu turno',
  pausa: 'La mesa está en pausa',
  config: 'Opción no válida',
  desconocido: 'Acción desconocida',
};

export function crearPartida(codigo) {
  return {
    codigo,
    fase: 'lobby',
    config: { ...CONFIG },
    jugadores: [],
    boton: -1,
    posiciones: { chica: -1, grande: -1 },
    ciegas: { chica: 0, grande: 0 },
    antes: 0,
    nivel: 0,
    nivelEn: null,
    restanteNivel: null,
    mano: 0,
    calle: null,
    mesa: [],
    baraja: [],
    apuestaMax: 0,
    ultimoIncremento: 0,
    subidas: 0,
    ultimoAgresor: null,
    turno: null,
    enBanco: false,
    ordenMostrar: [],
    mostrando: null,
    resultado: null,
    eliminados: [],
    terminar: false,
    siguienteEn: null,
    espera: 0,
    pausado: false,
    restante: null,
  };
}

export function buscarJugador(estado, id) {
  return estado.jugadores.find((jugador) => jugador.id === id);
}

function limpiarTexto(texto, maximo) {
  return String(texto ?? '').trim().slice(0, maximo);
}

function colorLibre(estado, pedido, id) {
  const ocupados = estado.jugadores
    .filter((jugador) => jugador.id !== id)
    .map((jugador) => jugador.color);

  if (COLORES.includes(pedido) && !ocupados.includes(pedido)) {
    return pedido;
  }

  return COLORES.find((color) => !ocupados.includes(color)) ?? 'blanco';
}

function nuevoJugador(id, nombre, color, stack) {
  return {
    id,
    nombre,
    color,
    conectado: true,
    stack,
    eliminado: false,
    privadas: [],
    estado: 'fuera',
    apuestaCalle: 0,
    total: 0,
    actuo: false,
    visto: 0,
    banco: TIEMPOS.banco,
    mostro: false,
    tiro: false,
    ganado: 0,
    mano: null,
  };
}

// Tiempo

function programar(estado, ahora, segundos) {
  estado.espera = segundos * 1000;

  if (estado.pausado) {
    estado.siguienteEn = null;
    estado.restante = segundos * 1000;
    return;
  }

  estado.siguienteEn = ahora + segundos * 1000;
}

function pausar(estado, pausado, ahora) {
  if (pausado === estado.pausado || estado.fase === 'lobby' || estado.fase === 'fin') {
    return;
  }

  estado.pausado = pausado;

  if (pausado) {
    estado.restante = estado.siguienteEn ? Math.max(0, estado.siguienteEn - ahora) : null;
    estado.restanteNivel = estado.nivelEn ? Math.max(0, estado.nivelEn - ahora) : null;
    estado.siguienteEn = null;
    estado.nivelEn = null;
    return;
  }

  estado.siguienteEn = estado.restante === null ? null : ahora + estado.restante;
  estado.nivelEn = estado.restanteNivel === null ? null : ahora + estado.restanteNivel;
  estado.restante = null;
  estado.restanteNivel = null;
}

// Asientos

function siguienteAsiento(estado, desde, cumple) {
  const total = estado.jugadores.length;

  for (let paso = 1; paso <= total; paso++) {
    const i = (desde + paso) % total;

    if (cumple(estado.jugadores[i])) {
      return i;
    }
  }

  return -1;
}

function enMano(jugador) {
  return jugador.estado === 'activo' || jugador.estado === 'allin';
}

// Ids en sentido horario empezando a la izquierda del botón
function ordenDesdeBoton(estado) {
  const total = estado.jugadores.length;

  return Array.from({ length: total }, (_, paso) => estado.jugadores[(estado.boton + 1 + paso) % total].id);
}

// Niveles

export function ciegasDeNivel(config, nivel) {
  const chica = config.ciega * NIVELES[Math.min(nivel, NIVELES.length - 1)];

  return { chica, grande: chica * 2 };
}

function subirNivel(estado, ahora) {
  if (estado.config.formato !== 'torneo' || !estado.nivelEn) {
    return;
  }

  while (ahora >= estado.nivelEn) {
    estado.nivel++;
    estado.nivelEn += estado.config.nivel * 60000;
  }
}

// Partida

function terminar(estado) {
  estado.fase = 'fin';
  estado.turno = null;
  estado.mostrando = null;
  estado.siguienteEn = null;
  estado.pausado = false;
  estado.restante = null;
}

// Ante de ciega grande: dinero muerto que va al bote principal; la ciega se cubre primero
function ponerAnte(estado, jugador) {
  const config = estado.config;
  const toca = config.ante === 'si' && (config.formato === 'cash' || estado.nivel >= NIVEL_ANTE);

  estado.antes = toca ? Math.min(estado.ciegas.grande, jugador.stack) : 0;
  jugador.stack -= estado.antes;

  if (jugador.stack === 0) {
    jugador.estado = 'allin';
  }
}

function iniciarMano(estado, ahora, azar) {
  const config = estado.config;
  const sentados = estado.jugadores.filter((jugador) => !jugador.eliminado);
  const tope = config.formato === 'cash' && config.manos > 0 && estado.mano >= config.manos;

  if (sentados.length < MIN_JUGADORES || estado.terminar || tope) {
    terminar(estado);
    return;
  }

  for (const jugador of estado.jugadores) {
    Object.assign(jugador, {
      privadas: [],
      estado: jugador.eliminado ? 'fuera' : 'activo',
      apuestaCalle: 0,
      total: 0,
      actuo: false,
      visto: 0,
      mostro: false,
      tiro: false,
      ganado: 0,
      mano: null,
    });
  }

  subirNivel(estado, ahora);

  estado.mano++;
  estado.ciegas = ciegasDeNivel(config, estado.nivel);
  const anterior = estado.posiciones;

  let chica;
  let grande;

  if (anterior.grande < 0) {
    // Primera mano: el botón avanza y las ciegas lo siguen
    estado.boton = siguienteAsiento(estado, estado.boton, enMano);
    chica = sentados.length === 2 ? estado.boton : siguienteAsiento(estado, estado.boton, enMano);
    grande = siguienteAsiento(estado, chica, enMano);
  } else if (sentados.length === 2) {
    // Mano a mano el botón pone la ciega pequeña
    grande = siguienteAsiento(estado, anterior.grande, enMano);
    chica = siguienteAsiento(estado, grande, enMano);
    estado.boton = chica;
  } else {
    // Botón muerto: la grande avanza un asiento con fichas; la chica y el botón la siguen aunque el asiento esté vacío
    grande = siguienteAsiento(estado, anterior.grande, enMano);
    chica = anterior.grande;
    estado.boton = anterior.chica;
  }

  estado.posiciones = { chica, grande };

  if (enMano(estado.jugadores[chica])) {
    ponerCiega(estado.jugadores[chica], estado.ciegas.chica);
  }

  ponerCiega(estado.jugadores[grande], estado.ciegas.grande);
  ponerAnte(estado, estado.jugadores[grande]);

  estado.baraja = barajar(config.variante === 'corta' ? BARAJA_CORTA : BARAJA, azar);
  estado.mesa = [];
  estado.calle = 'preflop';

  // Una carta a la vez desde la izquierda del botón
  for (let vuelta = 0; vuelta < PRIVADAS[config.variante]; vuelta++) {
    for (const id of ordenDesdeBoton(estado)) {
      const jugador = buscarJugador(estado, id);

      if (enMano(jugador)) {
        jugador.privadas.push(estado.baraja.shift());
      }
    }
  }

  estado.apuestaMax = estado.ciegas.grande;
  estado.ultimoIncremento = estado.ciegas.grande;
  estado.subidas = 1;
  estado.ultimoAgresor = null;
  estado.ordenMostrar = [];
  estado.mostrando = null;
  estado.resultado = null;
  estado.fase = 'apuestas';

  pasarTurno(estado, grande, ahora);
}

function pasarTurno(estado, desde, ahora) {
  const vivos = estado.jugadores.filter(enMano);

  if (vivos.length === 1) {
    ganarSinShowdown(estado, vivos[0], ahora);
    return;
  }

  if (calleCerrada(estado)) {
    cerrarCalle(estado, ahora);
    return;
  }

  const i = siguienteAsiento(estado, desde, (jugador) => debeActuar(estado, jugador));
  const jugador = estado.jugadores[i];

  estado.turno = i;
  estado.enBanco = false;
  programar(estado, ahora, jugador.conectado ? TIEMPOS.turno : TIEMPO_SIN_SENAL);
}

function repartirCalle(estado) {
  estado.calle = SIGUIENTE_CALLE[estado.calle];
  estado.baraja.shift();
  estado.mesa.push(...estado.baraja.splice(0, CARTAS_CALLE[estado.calle]));
}

function cerrarCalle(estado, ahora) {
  for (const jugador of estado.jugadores) {
    jugador.apuestaCalle = 0;
    jugador.actuo = false;
    jugador.visto = 0;
  }

  estado.turno = null;
  estado.apuestaMax = 0;
  estado.subidas = 0;

  if (estado.calle === 'river') {
    abrirShowdown(estado, ahora);
    return;
  }

  // Sin más apuestas posibles: se voltean todas y se reparte el resto
  if (estado.jugadores.filter((jugador) => jugador.estado === 'activo').length <= 1) {
    for (const jugador of estado.jugadores.filter(enMano)) {
      jugador.mostro = true;
    }

    estado.fase = 'calle';
    programar(estado, ahora, TIEMPOS.calle);
    return;
  }

  repartirCalle(estado);
  estado.ultimoAgresor = null;
  estado.ultimoIncremento = estado.config.estructura === 'fl' ? tamanoFijo(estado) : estado.ciegas.grande;
  pasarTurno(estado, estado.boton, ahora);
}

// Showdown

function manoDe(estado, jugador) {
  return mejorMano(jugador.privadas, estado.mesa, estado.config.variante);
}

// Solo Omaha Hi-Lo tiene baja; null si no califica
function bajaDe(estado, jugador) {
  return estado.config.variante === 'omaha8' ? mejorBaja(jugador.privadas, estado.mesa) : null;
}

// Los que tienen la mejor mano según la forma de evaluar
function mejores(jugadores, evaluar) {
  const manos = jugadores.map(evaluar);
  const mejor = manos.reduce((a, b) => (comparar(a, b) >= 0 ? a : b));
  const ids = jugadores.filter((_, i) => comparar(manos[i], mejor) === 0).map((jugador) => jugador.id);

  return { mano: mejor, ids };
}

// Puede ganar o empatar algún bote contra lo que ya se mostró
function puedeGanar(estado, jugador) {
  const { botes } = formarBotes(estado.jugadores);
  const propia = manoDe(estado, jugador);
  const baja = bajaDe(estado, jugador);

  return botes.some((bote) => {
    if (!bote.elegibles.includes(jugador.id)) {
      return false;
    }

    const mostradas = bote.elegibles
      .map((id) => buscarJugador(estado, id))
      .filter((otro) => otro.mostro && otro !== jugador);

    const alta = mostradas.every((otro) => comparar(propia, manoDe(estado, otro)) >= 0);

    const conBaja = baja && mostradas.every((otro) => {
      const suya = bajaDe(estado, otro);

      return !suya || comparar(baja, suya) >= 0;
    });

    return alta || conBaja;
  });
}

// Muestra primero el último agresor del river; si no hubo, el primero a la izquierda del botón
function abrirShowdown(estado, ahora) {
  const vivos = estado.jugadores.filter(enMano);
  const agresor = vivos.find((jugador) => jugador.id === estado.ultimoAgresor);
  const primero = agresor ? estado.jugadores.indexOf(agresor) : siguienteAsiento(estado, estado.boton, enMano);
  const total = estado.jugadores.length;

  estado.ordenMostrar = Array.from({ length: total }, (_, paso) => estado.jugadores[(primero + paso) % total])
    .filter(enMano)
    .map((jugador) => jugador.id);

  avanzarShowdown(estado, ahora);
}

function avanzarShowdown(estado, ahora) {
  for (const id of estado.ordenMostrar) {
    const jugador = buscarJugador(estado, id);

    if (jugador.mostro || jugador.tiro) {
      continue;
    }

    if (puedeGanar(estado, jugador)) {
      jugador.mostro = true;
      continue;
    }

    estado.fase = 'mostrar';
    estado.mostrando = id;
    programar(estado, ahora, jugador.conectado ? TIEMPOS.mostrar : TIEMPO_SIN_SENAL);
    return;
  }

  resolver(estado, ahora);
}

function cobrar(estado, jugador, monto) {
  jugador.stack += monto;
  jugador.ganado += monto;
}

function resolver(estado, ahora) {
  const { botes, devoluciones } = formarBotes(estado.jugadores);

  botes[0].monto += estado.antes;
  const orden = ordenDesdeBoton(estado);

  for (const [id, monto] of Object.entries(devoluciones)) {
    buscarJugador(estado, id).stack += monto;
  }

  for (const jugador of estado.jugadores.filter((otro) => otro.mostro)) {
    const baja = bajaDe(estado, jugador);

    jugador.mano = baja ? `${manoDe(estado, jugador).nombre}, baja ${baja.nombre}` : manoDe(estado, jugador).nombre;
  }

  estado.resultado = { sinShowdown: false, botes: [] };

  for (const bote of botes) {
    const elegibles = bote.elegibles.map((id) => buscarJugador(estado, id));
    const mostrados = elegibles.filter((jugador) => jugador.mostro);
    const candidatos = mostrados.length > 0 ? mostrados : elegibles;
    const alta = mejores(candidatos, (jugador) => manoDe(estado, jugador));
    const conBaja = candidatos.filter((jugador) => bajaDe(estado, jugador));
    const baja = conBaja.length > 0 ? mejores(conBaja, (jugador) => bajaDe(estado, jugador)) : null;

    // Con baja el bote se parte en dos; la ficha impar va a la mitad alta
    const mitadBaja = baja ? Math.floor(bote.monto / 2) : 0;

    const pagos = [repartir(bote.monto - mitadBaja, alta.ids, orden), baja ? repartir(mitadBaja, baja.ids, orden) : {}];

    for (const pago of pagos) {
      for (const [id, monto] of Object.entries(pago)) {
        cobrar(estado, buscarJugador(estado, id), monto);
      }
    }

    estado.resultado.botes.push({
      monto: bote.monto,
      ganadores: alta.ids,
      mano: alta.mano.nombre,
      cartas: alta.mano.cartas,
      baja: baja && { ganadores: baja.ids, mano: baja.mano.nombre, cartas: baja.mano.cartas },
    });
  }

  cerrarMano(estado, ahora);
}

function ganarSinShowdown(estado, ganador, ahora) {
  const monto = estado.jugadores.reduce((suma, jugador) => suma + jugador.total, estado.antes);

  cobrar(estado, ganador, monto);
  estado.resultado = { sinShowdown: true, botes: [{ monto, ganadores: [ganador.id], mano: null, cartas: [] }] };
  cerrarMano(estado, ahora);
}

function cerrarMano(estado, ahora) {
  estado.fase = 'resultado';
  estado.turno = null;
  estado.mostrando = null;
  programar(estado, ahora, TIEMPOS.resultado);
}

// Quien se queda sin fichas sale; el de menor aportación sale primero
function eliminar(estado) {
  const sinFichas = estado.jugadores
    .filter((jugador) => !jugador.eliminado && jugador.stack === 0)
    .sort((a, b) => a.total - b.total);

  for (const jugador of sinFichas) {
    jugador.eliminado = true;
    estado.eliminados.push(jugador.id);
  }
}

// Acciones

function unir(estado, accion) {
  const existente = buscarJugador(estado, accion.id);
  const nombre = limpiarTexto(accion.nombre, 20) || 'Jugador';

  if (existente) {
    existente.conectado = true;
    existente.nombre = nombre;
    return null;
  }

  if (estado.fase !== 'lobby') {
    return ERRORES.empezada;
  }

  if (estado.jugadores.length >= MAX_JUGADORES) {
    return ERRORES.llena;
  }

  estado.jugadores.push(nuevoJugador(accion.id, nombre, colorLibre(estado, accion.color, accion.id), estado.config.stack));

  return null;
}

function salir(estado, accion) {
  if (estado.fase === 'lobby') {
    estado.jugadores = estado.jugadores.filter((jugador) => jugador.id !== accion.id);
    return null;
  }

  const jugador = buscarJugador(estado, accion.id);

  if (jugador) {
    jugador.conectado = false;
  }

  return null;
}

function color(estado, accion) {
  const jugador = buscarJugador(estado, accion.id);

  if (jugador) {
    jugador.color = colorLibre(estado, accion.color, accion.id);
  }

  return null;
}

function configurar(estado, accion) {
  if (estado.fase !== 'lobby') {
    return ERRORES.fase;
  }

  for (const [clave, valores] of Object.entries(OPCIONES)) {
    if (!(clave in accion)) {
      continue;
    }

    if (!valores.includes(accion[clave])) {
      return ERRORES.config;
    }

    estado.config[clave] = accion[clave];

    if (clave === 'variante') {
      estado.config.estructura = ESTRUCTURA_TIPICA[accion.variante];
    }
  }

  return null;
}

function iniciar(estado, ahora, azar) {
  if (estado.fase !== 'lobby') {
    return ERRORES.fase;
  }

  if (estado.jugadores.length < MIN_JUGADORES) {
    return ERRORES.pocos;
  }

  for (const jugador of estado.jugadores) {
    jugador.stack = estado.config.stack;
  }

  estado.nivel = 0;
  estado.nivelEn = estado.config.formato === 'torneo' ? ahora + estado.config.nivel * 60000 : null;
  estado.boton = Math.floor(azar() * estado.jugadores.length) - 1;

  iniciarMano(estado, ahora, azar);

  return null;
}

function jugar(estado, accion, ahora) {
  if (estado.fase !== 'apuestas') {
    return ERRORES.fase;
  }

  if (estado.pausado) {
    return ERRORES.pausa;
  }

  const jugador = estado.jugadores[estado.turno];

  if (jugador?.id !== accion.id) {
    return ERRORES.turno;
  }

  const error = apostar(estado, jugador, accion.tipo, accion.monto);

  if (error) {
    return error;
  }

  // Lo que sobró del banco de tiempo se conserva
  if (estado.enBanco) {
    jugador.banco = Math.max(0, Math.round((estado.siguienteEn - ahora) / 1000));
  }

  pasarTurno(estado, estado.turno, ahora);

  return null;
}

function mostrar(estado, accion, ahora) {
  if (estado.fase !== 'mostrar' || estado.mostrando !== accion.id) {
    return ERRORES.fase;
  }

  const jugador = buscarJugador(estado, accion.id);

  jugador.mostro = Boolean(accion.si);
  jugador.tiro = !accion.si;
  avanzarShowdown(estado, ahora);

  return null;
}

// Se acabó la espera de la fase
function tiempo(estado, ahora, azar) {
  if (estado.pausado || !estado.siguienteEn || ahora < estado.siguienteEn) {
    return null;
  }

  if (estado.fase === 'apuestas') {
    const jugador = estado.jugadores[estado.turno];

    if (!estado.enBanco && jugador.banco > 0 && jugador.conectado) {
      estado.enBanco = true;
      programar(estado, ahora, jugador.banco);
      jugador.banco = 0;
      return null;
    }

    apostar(estado, jugador, limites(estado, jugador).puedePasar ? 'pasar' : 'retirarse');
    pasarTurno(estado, estado.turno, ahora);
  } else if (estado.fase === 'calle') {
    repartirCalle(estado);

    if (estado.calle === 'river') {
      resolver(estado, ahora);
    } else {
      programar(estado, ahora, TIEMPOS.calle);
    }
  } else if (estado.fase === 'mostrar') {
    buscarJugador(estado, estado.mostrando).tiro = true;
    avanzarShowdown(estado, ahora);
  } else if (estado.fase === 'resultado') {
    eliminar(estado);
    iniciarMano(estado, ahora, azar);
  }

  return null;
}

function otraPartida(estado) {
  if (estado.fase !== 'fin') {
    return ERRORES.fase;
  }

  const nueva = crearPartida(estado.codigo);

  nueva.config = estado.config;

  nueva.jugadores = estado.jugadores
    .filter((jugador) => jugador.conectado)
    .map((jugador) => nuevoJugador(jugador.id, jugador.nombre, jugador.color, estado.config.stack));

  Object.assign(estado, nueva);

  return null;
}

// Termina al cerrar la mano en curso
function terminarAlCerrar(estado) {
  if (estado.fase === 'lobby' || estado.fase === 'fin') {
    return ERRORES.fase;
  }

  estado.terminar = true;

  if (estado.fase === 'resultado') {
    terminar(estado);
  }

  return null;
}

// Aplica una acción sobre una copia y devuelve el nuevo estado o un error
export function aplicar(estado, accion, ahora = Date.now(), azar = Math.random) {
  const copia = structuredClone(estado);
  let error = null;

  if (accion.tipo === 'unir') {
    error = unir(copia, accion);
  } else if (accion.tipo === 'salir') {
    error = salir(copia, accion);
  } else if (accion.tipo === 'color') {
    error = color(copia, accion);
  } else if (accion.tipo === 'configurar') {
    error = configurar(copia, accion);
  } else if (accion.tipo === 'iniciar') {
    error = iniciar(copia, ahora, azar);
  } else if (ACCIONES_MANO.includes(accion.tipo)) {
    error = jugar(copia, accion, ahora);
  } else if (accion.tipo === 'mostrar') {
    error = mostrar(copia, accion, ahora);
  } else if (accion.tipo === 'tiempo') {
    error = tiempo(copia, ahora, azar);
  } else if (accion.tipo === 'pausa') {
    pausar(copia, Boolean(accion.pausado), ahora);
  } else if (accion.tipo === 'terminar') {
    error = terminarAlCerrar(copia);
  } else if (accion.tipo === 'otraPartida') {
    error = otraPartida(copia);
  } else {
    error = ERRORES.desconocido;
  }

  return error ? { estado, error } : { estado: copia, error: null };
}

// Lo que ve el jugador en turno
export function opciones(estado, id) {
  const jugador = estado.jugadores[estado.turno];

  if (estado.fase !== 'apuestas' || jugador?.id !== id) {
    return null;
  }

  return limites(estado, jugador);
}

// Vivos por fichas y luego eliminados del último al primero
export function ranking(estado) {
  const vivos = estado.jugadores.filter((jugador) => !jugador.eliminado).sort((a, b) => b.stack - a.stack);
  const fuera = [...estado.eliminados].reverse().map((id) => buscarJugador(estado, id)).filter(Boolean);

  return [...vivos, ...fuera];
}

// Sin baraja ni privadas ajenas. Con id, incluye las privadas de ese jugador.
export function publico(estado, id = null) {
  const jugadores = estado.jugadores.map((jugador) => {
    const visible = jugador.mostro || jugador.id === id;
    const ocultas = jugador.estado === 'retirado' ? [] : jugador.privadas.map(() => null);

    return { ...jugador, privadas: visible ? jugador.privadas : ocultas };
  });

  return {
    ...estado,
    baraja: estado.baraja.length,
    jugadores,
  };
}
