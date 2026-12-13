// Celular del jugador: sus cartas, sus decisiones y la tabla de manos

import { opciones, ranking } from '../reglas/mano.js';
import { CATEGORIAS, ordenCategorias } from '../reglas/evaluar.js';
import { esc, fichas, cartas, colorJugador, logo, icono, barraTiempo, pintar, esqueleto, region, COLORES, VARIANTES } from '../comun/html.js';
import { tablero, boteTexto, turnoDe, ganadoras } from '../monitor/mesa.js';
import { botonSonido } from '../monitor/monitor.js';
import { imagen, nombreCarta } from '../mazo/cartas.js';

// Ejemplo y explicación de cada mano, con cartas del 6 al as para que valgan en todas las barajas
const EJEMPLOS = {
  escaleraColor: ['T♥ 9♥ 8♥ 7♥ 6♥', 'Cinco seguidas del mismo palo. La de as es la escalera real'],
  poker: ['Q♠ Q♥ Q♦ Q♣ 7♠', 'Cuatro del mismo valor'],
  full: ['K♠ K♥ K♦ 7♣ 7♠', 'Un trío y una pareja'],
  color: ['A♦ J♦ 9♦ 7♦ 6♦', 'Cinco del mismo palo, no seguidas'],
  escalera: ['T♣ 9♦ 8♠ 7♥ 6♣', 'Cinco seguidas de distintos palos'],
  trio: ['7♠ 7♥ 7♦ K♣ 9♠', 'Tres del mismo valor'],
  doble: ['J♠ J♦ 8♣ 8♥ A♠', 'Dos parejas distintas'],
  pareja: ['9♠ 9♥ A♦ Q♣ 6♠', 'Dos del mismo valor'],
  alta: ['A♠ J♦ 9♣ 7♥ 6♠', 'Ninguna de las anteriores: manda la más alta'],
};

const PALO = {
  '♠': 'Picas',
  '♥': 'Corazones',
  '♦': 'Diamantes',
  '♣': 'Treboles',
};

const RANGO = {
  A: 'As',
  K: 'Rey',
  Q: 'Reina',
  J: 'Jota',
  T: 'Diez',
  9: 'Nueve',
  8: 'Ocho',
  7: 'Siete',
  6: 'Seis',
};

// Lo que cambia en cada variante
const NOTAS = {
  holdem: ['Usa cualquier combinación de tus 2 cartas y las 5 de la mesa.'],
  omaha: ['Usa exactamente 2 de tus 4 cartas y 3 de la mesa.'],
  omaha8: [
    'Usa exactamente 2 de tus 4 cartas y 3 de la mesa, para la alta y para la baja.',
    'La mitad del bote es para la mejor baja: cinco valores distintos de 8 o menos. El as vale 1 y la mejor es 5-4-3-2-A.',
    'Si nadie tiene baja, la alta gana todo.',
    'Esta tabla es la de la alta.',
  ],
  corta: [
    'Baraja de 36 cartas, del 6 al as.',
    'El color vence al full. La escalera sigue por encima del trío.',
    'A-6-7-8-9 es escalera.',
  ],
};

function buscar(estado, id) {
  return estado.jugadores.find((jugador) => jugador.id === id);
}

// 'T♥' es el diez de corazones
function abanico(ejemplo) {
  const imagenes = ejemplo.split(' ').map((texto) => {
    const id = `${PALO[texto[1]]}_${RANGO[texto[0]]}`;

    return `<img class="carta" src="${imagen(id)}" alt="${esc(nombreCarta(id))}" />`;
  });

  return `<div class="cartas abanico">${imagenes.join('')}</div>`;
}

function tabla(variante) {
  const filas = ordenCategorias(variante).map((clave) => {
    const [ejemplo, texto] = EJEMPLOS[clave];

    return `
      <li>
        ${abanico(ejemplo)}
        <div>
          <strong>${CATEGORIAS[clave]}</strong>
          <p class="tenue">${texto}</p>
        </div>
      </li>
    `;
  });

  const notas = NOTAS[variante].map((nota) => `<li>${nota}</li>`);

  return `
    <header class="tabla-cabeza">
      <h2 class="titulo-carta">${VARIANTES[variante]}</h2>
      <button class="fantasma icono-solo" data-accion="cerrarTabla" aria-label="Cerrar">${icono('cerrar')}</button>
    </header>
    <p class="cuerpo">Gana la mejor mano de cinco cartas. Van de la más fuerte a la más débil.</p>
    <ol class="tabla-manos">${filas.join('')}</ol>
    <ul class="tabla-notas">${notas.join('')}</ul>
  `;
}

function colores(estado, yo) {
  const ocupados = estado.jugadores.filter((otro) => otro.id !== yo.id).map((otro) => otro.color);
  const mio = buscar(estado, yo.id)?.color;

  const botones = COLORES.map((color) => {
    const tomado = ocupados.includes(color);

    return `<button type="button" class="muestra" data-accion="color" data-valor="${color}" aria-pressed="${mio === color}" aria-label="Color ${color}" ${tomado ? 'disabled' : ''} ${colorJugador(color)}></button>`;
  });

  return `<div class="muestras">${botones.join('')}</div>`;
}

function enLobby(estado, yo) {
  const nombres = estado.jugadores.map((jugador) => `<li ${colorJugador(jugador.color)}><span class="ficha-color"></span><span class="nombre">${esc(jugador.nombre)}</span></li>`);

  return `
    <section class="tarjeta">
      <h1 class="titulo-carta">Ya estás en la mesa</h1>
      <p class="tenue">La partida empieza cuando el anfitrión la inicie.</p>
      <p class="etiqueta">Tu color</p>
      ${colores(estado, yo)}
    </section>
    <section class="tarjeta">
      <h2 class="subtitulo">En la mesa (${estado.jugadores.length})</h2>
      <ul class="jugadores">${nombres.join('')}</ul>
    </section>
  `;
}

function mesaChica(estado) {
  return `
    <section class="mesa-chica">
      <p class="etiqueta"><strong>${boteTexto(estado)}</strong></p>
      ${tablero(estado)}
    </section>
  `;
}

function misCartas(estado, jugador) {
  const retirado = jugador.estado === 'retirado' ? '<p class="tenue">Te retiraste de esta mano.</p>' : '';
  const mano = jugador.mano ? `<p class="mi-mano">${esc(jugador.mano)}</p>` : '';
  const apuesta = jugador.apuestaCalle > 0 ? `<span class="apuesta-calle">En la mesa ${fichas(jugador.apuestaCalle)}</span>` : '';

  return `
    <section class="mis-cartas ${jugador.estado === 'retirado' ? 'apagado' : ''}" data-cuantas="${jugador.privadas.length}">
      ${cartas(jugador.privadas, `yo-${estado.mano}`, ganadoras(estado))}
      ${mano}
      ${retirado}
      ${apuesta}
    </section>
  `;
}

function controles(estado, jugador, ctx) {
  const limite = opciones(estado, jugador.id);
  const banco = jugador.banco > 0 && !estado.enBanco ? `<span>${icono('reloj')}Banco ${jugador.banco} s</span>` : '';
  const enBanco = estado.enBanco ? `<span class="fuerte">${icono('reloj')}Usando el banco</span>` : '';
  const igualar = limite.puedePasar
    ? '<button class="secundario grande" data-accion="pasar">Pasar</button>'
    : `<button class="secundario grande" data-accion="igualar">${limite.igualar >= jugador.stack ? 'All-in' : 'Igualar'} ${fichas(limite.igualar)}</button>`;

  let subir = '';

  if (limite.puedeSubir) {
    const monto = Math.min(Math.max(ctx.monto ?? limite.minimo, limite.minimo), limite.maximo);
    const verbo = estado.apuestaMax === 0 ? 'Apostar' : 'Subir a';
    const fijo = limite.minimo === limite.maximo;
    const paso = estado.ciegas.chica;

    const deslizador = fijo ? '' : `
      <div class="deslizador">
        <button class="fantasma icono-solo" data-accion="menos" aria-label="Bajar">−</button>
        <input type="range" min="${limite.minimo}" max="${limite.maximo}" step="${paso}" value="${monto}" data-monto aria-label="Monto" />
        <button class="fantasma icono-solo" data-accion="mas" aria-label="Subir">+</button>
        <button class="fantasma" data-accion="maximo">${limite.maximo === limite.todo ? 'All-in' : 'Bote'}</button>
      </div>
    `;

    subir = `
      ${deslizador}
      <button class="primario grande" data-accion="subir" data-valor="${monto}">${verbo} <span data-texto-monto>${fichas(monto)}</span></button>
    `;
  }

  return `
    <p class="tu-turno" role="status">Tu turno</p>
    <p class="banco">${banco}${enBanco}</p>
    <div class="botones-juego">
      <button class="fantasma grande" data-accion="retirarse">Retirarse</button>
      ${igualar}
    </div>
    ${subir}
  `;
}

function decidirMostrar() {
  return `
    <p class="tu-turno" role="status">Tu mano no gana</p>
    <p class="cuerpo">Puedes enseñarla o tirarla sin mostrar.</p>
    <div class="botones-juego">
      <button class="secundario grande" data-accion="mostrar" data-valor="no">Tirar</button>
      <button class="primario grande" data-accion="mostrar" data-valor="si">Mostrar</button>
    </div>
  `;
}

function resultado(jugador) {
  const neto = jugador.ganado - jugador.total;
  const clase = neto > 0 ? 'buena' : neto < 0 ? 'mala' : '';
  const texto = neto > 0 ? 'Ganaste' : neto < 0 ? 'Perdiste' : 'Quedaste igual';
  const signo = neto > 0 ? '+' : '';

  return `<section class="tarjeta aviso-final ${clase}"><h1 class="titulo-carta">${texto}</h1><p class="apuesta-monto">${signo}${fichas(neto)}</p></section>`;
}

function enMesa(estado, jugador, ctx) {
  if (jugador.eliminado) {
    const lugar = ranking(estado).findIndex((otro) => otro.id === jugador.id) + 1;

    return `
      ${mesaChica(estado)}
      <section class="tarjeta aviso-final mala"><h1 class="titulo-carta">Eliminado</h1><p>Vas en el lugar ${lugar}. Mira la mesa hasta el final.</p></section>
    `;
  }

  const turno = turnoDe(estado);
  const enJuego = jugador.estado === 'activo' || jugador.estado === 'allin';

  let decision = '';

  if (turno?.id === jugador.id) {
    decision = controles(estado, jugador, ctx);
  } else if (estado.fase === 'mostrar' && estado.mostrando === jugador.id) {
    decision = decidirMostrar();
  } else if (turno) {
    decision = `<p class="espera" role="status">Turno de ${esc(turno.nombre)}</p>`;
  } else if (estado.fase === 'resultado' && (enJuego || jugador.total > 0)) {
    decision = resultado(jugador);
  }

  return `
    ${mesaChica(estado)}
    ${misCartas(estado, jugador)}
    ${decision}
    ${barraTiempo(estado, ctx.ahora)}
  `;
}

function enFin(estado, jugador) {
  const lista = ranking(estado);
  const lugar = lista.findIndex((otro) => otro.id === jugador.id) + 1;

  return `
    <section class="tarjeta aviso-final ${lugar === 1 ? 'buena' : ''}">
      <h1 class="titulo-carta">${lugar === 1 ? 'Ganaste la partida' : `Lugar ${lugar} de ${lista.length}`}</h1>
      <p class="apuesta-monto">${fichas(jugador.stack)}</p>
      <p>${lugar === 1 ? 'Te quedaste con la mesa.' : `Ganó ${esc(lista[0].nombre)}.`}</p>
    </section>
  `;
}

function cuerpo(estado, jugador, ctx) {
  if (estado.fase === 'lobby') {
    return enLobby(estado, ctx.yo);
  }

  if (estado.fase === 'fin') {
    return enFin(estado, jugador);
  }

  return enMesa(estado, jugador, ctx);
}

export function montarJugador(raiz, ctx) {
  const { estado, yo } = ctx;
  const jugador = buscar(estado, yo.id);

  esqueleto(raiz, 'jugador', `
    <main class="jugador">
      <header class="barra">
        ${logo()}
        <p class="clave-mini" data-region="quien"></p>
        <p class="saldo-mio" data-region="saldo"></p>
        <div class="mandos" data-region="mandos"></div>
      </header>
      <div class="jugador-cuerpo" data-region="cuerpo"></div>
      <dialog class="tabla" id="tabla" data-region="tabla"></dialog>
    </main>
  `);

  raiz.querySelector('.jugador').setAttribute('style', `--color-ficha: var(--jugador-${jugador?.color ?? 'blanco'})`);

  const botonTabla = estado.fase === 'lobby' ? '' : `<button class="fantasma icono-solo" data-accion="tabla" aria-label="Tabla de manos" title="Tabla de manos">${icono('tabla')}</button>`;

  pintar(region(raiz, 'quien'), `<strong>${esc(jugador?.nombre ?? yo.nombre)}</strong>Sala ${esc(estado.codigo)}`);
  pintar(region(raiz, 'saldo'), jugador ? `<span class="tenue">Fichas</span>${fichas(jugador.stack)}` : '');
  pintar(region(raiz, 'mandos'), `${botonTabla}${botonSonido()}<button class="fantasma icono-solo" data-accion="salir" aria-label="Salir" title="Salir">${icono('salir')}</button>`);
  pintar(region(raiz, 'tabla'), tabla(estado.config.variante));

  if (!jugador) {
    pintar(region(raiz, 'cuerpo'), '<section class="tarjeta"><p class="cuerpo">Entrando a la mesa.</p></section>');
    return;
  }

  pintar(region(raiz, 'cuerpo'), cuerpo(estado, jugador, ctx));
}
