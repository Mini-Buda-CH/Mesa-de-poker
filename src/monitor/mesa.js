// Piezas de la mesa que comparten el panel del anfitrión, el proyector y el celular

import { esc, fichas, cartas, colorJugador, VARIANTES, ESTRUCTURAS, CALLES } from '../comun/html.js';
import { ciegasDeNivel } from '../reglas/mano.js';

// Textos del estado de cada asiento
const ESTADOS = {
  retirado: 'Retirado',
  allin: 'All-in',
  fuera: 'Fuera',
};

export function turnoDe(estado) {
  return estado.fase === 'apuestas' ? estado.jugadores[estado.turno] : null;
}

export function bote(estado) {
  return estado.jugadores.reduce((suma, jugador) => suma + jugador.total, estado.antes ?? 0);
}

function buscar(estado, id) {
  return estado.jugadores.find((jugador) => jugador.id === id);
}

// Cartas de la mano ganadora para resaltarlas
export function ganadoras(estado) {
  return estado.fase === 'resultado' ? estado.resultado?.botes[0]?.cartas ?? [] : [];
}

// Cinco lugares; los vacíos se marcan para que el tablero no salte
export function tablero(estado) {
  const huecos = Array.from({ length: 5 - estado.mesa.length }, () => '<span class="hueco"></span>');

  return `
    <div class="tablero">
      ${cartas(estado.mesa, `mesa-${estado.mano}`, ganadoras(estado))}
      ${huecos.join('')}
    </div>
  `;
}

export function boteTexto(estado) {
  if (estado.fase === 'resultado' && estado.resultado.botes.length > 1) {
    return estado.resultado.botes.map((otro, i) => `${i === 0 ? 'Principal' : 'Secundario'} ${fichas(otro.monto)}`).join(', ');
  }

  return `Bote ${fichas(bote(estado))}`;
}

function marcas(estado, i) {
  const lista = [];

  if (estado.boton === i) {
    lista.push('<span class="marca-boton" title="Botón">D</span>');
  }

  // Con botón muerto la chica puede quedar en un asiento vacío
  if (estado.posiciones.chica === i && !estado.jugadores[i].eliminado && estado.jugadores.filter((jugador) => !jugador.eliminado).length > 2) {
    lista.push('<span class="marca-ciega">CP</span>');
  }

  if (estado.posiciones.grande === i) {
    lista.push('<span class="marca-ciega">CG</span>');
  }

  return lista.join('');
}

function estadoAsiento(estado, jugador) {
  if (estado.fase === 'resultado' && jugador.ganado > 0) {
    return `<span class="etiqueta-mano buena">Gana ${fichas(jugador.ganado)}</span>`;
  }

  if (jugador.mano && estado.fase === 'resultado') {
    return `<span class="etiqueta-mano">${esc(jugador.mano)}</span>`;
  }

  if (estado.fase === 'mostrar' && estado.mostrando === jugador.id) {
    return '<span class="etiqueta-mano">Decide</span>';
  }

  if (jugador.tiro) {
    return '<span class="etiqueta-mano">Tiró</span>';
  }

  if (!jugador.conectado && jugador.estado !== 'fuera') {
    return '<span class="etiqueta-mano mala">Sin señal</span>';
  }

  const texto = ESTADOS[jugador.estado];

  return texto ? `<span class="etiqueta-mano ${jugador.estado === 'allin' ? 'fuerte' : ''}">${texto}</span>` : '';
}

// La posición extra se une al color en un solo atributo style
export function asiento(estado, jugador, posicion = '') {
  const i = estado.jugadores.indexOf(jugador);
  const clases = ['asiento'];

  if (turnoDe(estado)?.id === jugador.id || estado.mostrando === jugador.id) {
    clases.push('en-turno');
  }

  if (jugador.estado === 'retirado' || jugador.estado === 'fuera') {
    clases.push('apagado');
  }

  if (estado.fase === 'resultado' && jugador.ganado > 0) {
    clases.push('ganador');
  }

  const apuesta = jugador.apuestaCalle > 0 ? `<span class="apuesta-calle">${fichas(jugador.apuestaCalle)}</span>` : '';
  const mano = jugador.privadas.length > 0 ? cartas(jugador.privadas, `${jugador.id}-${estado.mano}`, ganadoras(estado)) : '';

  return `
    <li class="${clases.join(' ')}" ${colorJugador(jugador.color).replace(/"$/, ` ${posicion}"`)}>
      <div class="asiento-cartas">${mano}</div>
      <div class="asiento-placa">
        <header class="asiento-cabeza">
          <span class="ficha-color"></span>
          <span class="nombre" title="${esc(jugador.nombre)}">${esc(jugador.nombre)}</span>
          <span class="marcas">${marcas(estado, i)}</span>
        </header>
        <p class="asiento-pie">
          <span class="saldo">${jugador.eliminado ? 'Eliminado' : fichas(jugador.stack)}</span>
          ${estadoAsiento(estado, jugador)}
        </p>
      </div>
      ${apuesta}
    </li>
  `;
}

// Lista en español: Ana, Beto y Carla
const LISTA = new Intl.ListFormat('es', { type: 'conjunction' });

function nombres(estado, ids) {
  return LISTA.format(ids.map((id) => esc(buscar(estado, id)?.nombre)));
}

// Un aviso largo va más chico para no tapar el tablero ni los asientos
const LARGO = 60;

function ganan(estado, ids, mano) {
  const verbo = ids.length > 1 ? 'Empatan' : 'Gana';
  const texto = mano ? `${verbo} ${nombres(estado, ids)} con ${esc(mano)}` : `${verbo} ${nombres(estado, ids)}`;

  return texto.length > LARGO ? `<span class="linea-chica">${texto}</span>` : texto;
}

// Omaha Hi-Lo: cada mitad en su línea, con su etiqueta y sin verbo
function mitad(estado, titulo, parte) {
  return `<span class="linea-chica">${titulo}: ${nombres(estado, parte.ganadores)} con ${esc(parte.mano)}</span>`;
}

export function aviso(estado) {
  const turno = turnoDe(estado);

  if (turno) {
    return `Turno de ${esc(turno.nombre)}`;
  }

  if (estado.fase === 'calle') {
    return 'All-in: se reparte el tablero';
  }

  if (estado.fase === 'mostrar') {
    return `${esc(buscar(estado, estado.mostrando)?.nombre)} decide si muestra`;
  }

  if (estado.fase === 'resultado') {
    const principal = estado.resultado.botes[0];

    if (principal.baja) {
      return `${mitad(estado, 'Alta', principal)}${mitad(estado, 'Baja', principal.baja)}`;
    }

    return ganan(estado, principal.ganadores, principal.mano);
  }

  return '';
}

export function infoMesa(estado) {
  const { chica, grande } = estado.ciegas;
  const calle = CALLES[estado.calle] ?? '';

  const ante = estado.antes > 0 ? `Ante ${fichas(estado.antes)}` : '';

  return [VARIANTES[estado.config.variante], ESTRUCTURAS[estado.config.estructura], `Ciegas ${fichas(chica)}/${fichas(grande)}`, ante, calle];
}

// Datos de la mesa como piezas separadas, sin puntos intermedios
export function datos(lista) {
  return lista.filter(Boolean).map((texto) => `<span>${texto}</span>`).join('');
}

// Torneo: nivel actual y cuándo sube. Cash: número de mano.
export function relojNivel(estado, ahora) {
  if (estado.config.formato !== 'torneo') {
    const tope = estado.config.manos > 0 ? ` de ${estado.config.manos}` : '';

    return `Mano ${estado.mano}${tope}`;
  }

  const siguiente = ciegasDeNivel(estado.config, estado.nivel + 1);
  const restante = estado.nivelEn ? Math.max(0, estado.nivelEn - ahora) : estado.restanteNivel ?? 0;
  const minutos = Math.floor(restante / 60000);
  const segundos = String(Math.floor((restante % 60000) / 1000)).padStart(2, '0');

  return `Nivel ${estado.nivel + 1}, sube a ${fichas(siguiente.chica)}/${fichas(siguiente.grande)} en ${minutos}:${segundos}`;
}

export function podio(lista) {
  const filas = lista.map((jugador, i) => `
    <li ${colorJugador(jugador.color)}>
      <span class="lugar">${i + 1}</span>
      <span class="ficha-color"></span>
      <span class="nombre" title="${esc(jugador.nombre)}">${esc(jugador.nombre)}</span>
      <span class="saldo">${jugador.eliminado ? 'Eliminado' : fichas(jugador.stack)}</span>
    </li>
  `);

  return `<ol class="ranking podio">${filas.join('')}</ol>`;
}
