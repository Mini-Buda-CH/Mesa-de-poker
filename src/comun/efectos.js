// Sonidos y vibración según lo que cambió en la mesa

import { sonar, vibrar } from './sonido.js';

function cartasEnMesa(estado) {
  const privadas = estado.jugadores.reduce((suma, jugador) => suma + jugador.privadas.length, 0);

  return estado.mesa.length + privadas;
}

function fichasEnMesa(estado) {
  return estado.jugadores.reduce((suma, jugador) => suma + jugador.total, 0);
}

function turnoDe(estado) {
  return estado.fase === 'apuestas' ? estado.jugadores[estado.turno]?.id : null;
}

export function efectos(anterior, actual, rol, id) {
  // El monitor comparte bocinas con el proyector: solo suena uno
  if (!anterior || !actual || rol === 'monitor' || actual.fase === 'lobby') {
    return;
  }

  if (cartasEnMesa(actual) > cartasEnMesa(anterior)) {
    sonar('carta');
  } else if (fichasEnMesa(actual) > fichasEnMesa(anterior) && actual.mano === anterior.mano) {
    sonar('ficha');
  }

  const decide = turnoDe(actual) === id || (actual.fase === 'mostrar' && actual.mostrando === id);
  const decidia = turnoDe(anterior) === id || (anterior.fase === 'mostrar' && anterior.mostrando === id);

  if (rol === 'jugador' && decide && !decidia) {
    sonar('turno');
    vibrar();
  }

  if (actual.fase !== 'resultado' || anterior.fase === 'resultado') {
    return;
  }

  const yo = actual.jugadores.find((jugador) => jugador.id === id);

  if (rol === 'proyector' || yo?.ganado > 0) {
    sonar('gana');
  } else if (yo?.estado !== 'fuera') {
    sonar('pierde');
  }
}
