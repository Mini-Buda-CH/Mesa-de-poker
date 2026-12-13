// Baraja francesa. El id es el nombre del archivo: Palo_Rango

export const PALOS = ['Picas', 'Corazones', 'Diamantes', 'Treboles'];

export const RANGOS = ['Dos', 'Tres', 'Cuatro', 'Cinco', 'Seis', 'Siete', 'Ocho', 'Nueve', 'Diez', 'Jota', 'Reina', 'Rey', 'As'];

export const REVERSO = 'assets/cartas/Reverso.webp';

// Valor de póker: el as es alto
const VALORES = {
  Dos: 2,
  Tres: 3,
  Cuatro: 4,
  Cinco: 5,
  Seis: 6,
  Siete: 7,
  Ocho: 8,
  Nueve: 9,
  Diez: 10,
  Jota: 11,
  Reina: 12,
  Rey: 13,
  As: 14,
};

const NOMBRES_PALO = {
  Picas: 'picas',
  Corazones: 'corazones',
  Diamantes: 'diamantes',
  Treboles: 'tréboles',
};

export const BARAJA = PALOS.flatMap((palo) => RANGOS.map((rango) => `${palo}_${rango}`));

// Short Deck: sin doses, treses, cuatros ni cincos
export const BARAJA_CORTA = BARAJA.filter((id) => valor(id) >= 6);

export function rango(id) {
  return String(id).split('_')[1];
}

export function palo(id) {
  return String(id).split('_')[0];
}

export function valor(id) {
  return VALORES[rango(id)] ?? 0;
}

export function imagen(id) {
  return `assets/cartas/${id}.webp`;
}

export function nombreCarta(id) {
  return `${rango(id)} de ${NOMBRES_PALO[palo(id)]}`;
}
