// Límites y acciones de apuesta en No Limit, Pot Limit y Fixed Limit

import { TOPE_SUBIDAS } from './config.js';

// Textos de error de apuesta
export const ERRORES_APUESTA = {
  pasar: 'Hay una apuesta pendiente: iguala, sube o retírate',
  subir: 'Ahora no puedes subir',
  monto: 'Ese monto no está permitido',
};

// Fixed Limit: apuesta chica en preflop y flop, grande en turn y river
export function tamanoFijo(estado) {
  const chica = estado.calle === 'preflop' || estado.calle === 'flop';

  return chica ? estado.ciegas.grande : estado.ciegas.grande * 2;
}

export function bote(estado) {
  return estado.jugadores.reduce((suma, jugador) => suma + jugador.total, estado.antes ?? 0);
}

function poner(jugador, monto) {
  jugador.stack -= monto;
  jugador.apuestaCalle += monto;
  jugador.total += monto;
}

// Pone una ciega o lo que alcance del stack
export function ponerCiega(jugador, monto) {
  poner(jugador, Math.min(monto, jugador.stack));

  if (jugador.stack === 0) {
    jugador.estado = 'allin';
  }
}

// Incremento mínimo para que una subida reabra la acción
function umbral(estado) {
  return estado.config.estructura === 'fl' ? estado.ultimoIncremento / 2 : estado.ultimoIncremento;
}

export function debeActuar(estado, jugador) {
  return jugador.estado === 'activo' && (!jugador.actuo || jugador.apuestaCalle < estado.apuestaMax);
}

export function calleCerrada(estado) {
  const activos = estado.jugadores.filter((jugador) => jugador.estado === 'activo');

  if (activos.length === 1 && activos[0].apuestaCalle >= estado.apuestaMax) {
    return true;
  }

  return !activos.some((jugador) => debeActuar(estado, jugador));
}

export function limites(estado, jugador) {
  const estructura = estado.config.estructura;
  const falta = Math.max(0, estado.apuestaMax - jugador.apuestaCalle);
  const todo = jugador.apuestaCalle + jugador.stack;
  const otros = estado.jugadores.some((otro) => otro !== jugador && otro.estado === 'activo');
  const reabre = !jugador.actuo || estado.apuestaMax - jugador.visto >= umbral(estado);
  const tope = estructura !== 'fl' || estado.subidas < TOPE_SUBIDAS;

  let minimo = estado.apuestaMax + estado.ultimoIncremento;
  let maximo = todo;

  if (estructura === 'pl') {
    maximo = estado.apuestaMax + bote(estado) + falta;
  }

  if (estructura === 'fl') {
    minimo = estado.apuestaMax + tamanoFijo(estado);
    maximo = minimo;
  }

  return {
    puedePasar: falta === 0,
    igualar: Math.min(falta, jugador.stack),
    puedeSubir: reabre && tope && otros && todo > estado.apuestaMax,
    minimo: Math.min(minimo, todo),
    maximo: Math.min(maximo, todo),
    todo,
  };
}

// Aplica pasar, igualar, subir o retirarse. Devuelve un error o null.
export function apostar(estado, jugador, tipo, monto) {
  const limite = limites(estado, jugador);

  if (tipo === 'pasar' && !limite.puedePasar) {
    return ERRORES_APUESTA.pasar;
  }

  if (tipo === 'igualar') {
    poner(jugador, limite.igualar);
  }

  if (tipo === 'subir') {
    const total = Math.floor(Number(monto));

    if (!limite.puedeSubir) {
      return ERRORES_APUESTA.subir;
    }

    if (!Number.isFinite(total) || total < limite.minimo || total > limite.maximo) {
      return ERRORES_APUESTA.monto;
    }

    const incremento = total - estado.apuestaMax;

    // Un all-in corto no cambia el incremento ni reabre por sí solo
    if (incremento >= umbral(estado)) {
      estado.ultimoIncremento = estado.config.estructura === 'fl' ? estado.ultimoIncremento : incremento;
      estado.subidas++;
    }

    poner(jugador, total - jugador.apuestaCalle);
    estado.apuestaMax = total;
    estado.ultimoAgresor = jugador.id;
  }

  if (tipo === 'retirarse') {
    jugador.estado = 'retirado';
  }

  jugador.actuo = true;
  jugador.visto = estado.apuestaMax;

  if (jugador.estado === 'activo' && jugador.stack === 0) {
    jugador.estado = 'allin';
  }

  return null;
}
