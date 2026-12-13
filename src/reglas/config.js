// Mesa por defecto y opciones del lobby

export const CONFIG = {
  variante: 'holdem',
  estructura: 'nl',
  formato: 'torneo',
  stack: 10000,
  ciega: 50,
  nivel: 10,
  manos: 0,
  ante: 'no',
};

export const OPCIONES = {
  variante: ['holdem', 'omaha', 'omaha8', 'corta'],
  estructura: ['nl', 'pl', 'fl'],
  formato: ['torneo', 'cash'],
  stack: [5000, 10000, 20000],
  ciega: [25, 50, 100],
  nivel: [5, 10, 15],
  manos: [20, 50, 0],
  ante: ['no', 'si'],
};

// Cada variante empieza con su estructura típica
export const ESTRUCTURA_TIPICA = {
  holdem: 'nl',
  omaha: 'pl',
  omaha8: 'fl',
  corta: 'nl',
};

export const PRIVADAS = {
  holdem: 2,
  omaha: 4,
  omaha8: 4,
  corta: 2,
};

// Múltiplos de la ciega pequeña inicial en cada nivel del torneo
export const NIVELES = [1, 2, 3, 4, 6, 8, 10, 14, 20, 30, 40, 60, 80, 100, 150, 200];

// En torneo el ante de ciega grande empieza en el nivel 3
export const NIVEL_ANTE = 2;

// Fixed Limit: apuesta más tres subidas por calle
export const TOPE_SUBIDAS = 4;

export const MIN_JUGADORES = 2;

export const MAX_JUGADORES = 10;

// Segundos de cada espera
export const TIEMPOS = {
  turno: 30,
  banco: 60,
  mostrar: 10,
  calle: 1.6,
  resultado: 6,
};
