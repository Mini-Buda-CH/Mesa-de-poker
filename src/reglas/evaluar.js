// Mejor mano alta de cinco cartas. Short Deck cambia el orden; Omaha obliga a 2 privadas y 3 comunitarias.

import { valor, palo } from '../mazo/cartas.js';

// Categorías de menor a mayor
const ORDEN_NORMAL = ['alta', 'pareja', 'doble', 'trio', 'escalera', 'color', 'full', 'poker', 'escaleraColor'];

const ORDEN_CORTA = ['alta', 'pareja', 'doble', 'trio', 'escalera', 'full', 'color', 'poker', 'escaleraColor'];

// Nombres de cada valor para describir la mano
const SINGULAR = {
  2: 'dos',
  3: 'tres',
  4: 'cuatro',
  5: 'cinco',
  6: 'seis',
  7: 'siete',
  8: 'ocho',
  9: 'nueve',
  10: 'diez',
  11: 'jota',
  12: 'reina',
  13: 'rey',
  14: 'as',
};

const PLURAL = {
  2: 'doses',
  3: 'treses',
  4: 'cuatros',
  5: 'cincos',
  6: 'seises',
  7: 'sietes',
  8: 'ochos',
  9: 'nueves',
  10: 'dieces',
  11: 'jotas',
  12: 'reinas',
  13: 'reyes',
  14: 'ases',
};

// Nombre de cada categoría para la tabla de manos
export const CATEGORIAS = {
  escaleraColor: 'Escalera de color',
  poker: 'Póker',
  full: 'Full',
  color: 'Color',
  escalera: 'Escalera',
  trio: 'Trío',
  doble: 'Doble pareja',
  pareja: 'Pareja',
  alta: 'Carta alta',
};

// De mayor a menor, para la tabla de manos
export function ordenCategorias(variante) {
  return [...(variante === 'corta' ? ORDEN_CORTA : ORDEN_NORMAL)].reverse();
}

// Carta superior de la escalera, o 0 si no hay
function escalera(valores, corta) {
  const unicos = [...new Set(valores)].sort((a, b) => b - a);

  if (unicos.length !== 5) {
    return 0;
  }

  if (unicos[0] - unicos[4] === 4) {
    return unicos[0];
  }

  const baja = corta ? [14, 9, 8, 7, 6] : [14, 5, 4, 3, 2];

  return baja.every((v, i) => unicos[i] === v) ? baja[1] : 0;
}

function nombre(categoria, claves) {
  const [a, b] = claves;

  if (categoria === 'escaleraColor') {
    return a === 14 ? 'Escalera real' : `Escalera de color al ${SINGULAR[a]}`;
  }

  if (categoria === 'poker') {
    return `Póker de ${PLURAL[a]}`;
  }

  if (categoria === 'full') {
    return `Full de ${PLURAL[a]} y ${PLURAL[b]}`;
  }

  if (categoria === 'color') {
    return `Color al ${SINGULAR[a]}`;
  }

  if (categoria === 'escalera') {
    return `Escalera al ${SINGULAR[a]}`;
  }

  if (categoria === 'trio') {
    return `Trío de ${PLURAL[a]}`;
  }

  if (categoria === 'doble') {
    return `Doble pareja de ${PLURAL[a]} y ${PLURAL[b]}`;
  }

  if (categoria === 'pareja') {
    return `Pareja de ${PLURAL[a]}`;
  }

  return `Carta alta: ${SINGULAR[a]}`;
}

// Puntos comparables: categoría primero y después los desempates
export function evaluar5(cartas, variante = 'holdem') {
  const corta = variante === 'corta';
  const orden = corta ? ORDEN_CORTA : ORDEN_NORMAL;
  const valores = cartas.map(valor);
  const esColor = new Set(cartas.map(palo)).size === 1;
  const alta = escalera(valores, corta);
  const cuenta = new Map();

  for (const v of valores) {
    cuenta.set(v, (cuenta.get(v) ?? 0) + 1);
  }

  // Más repetidos primero y luego el valor mayor
  const grupos = [...cuenta.entries()].sort((a, b) => b[1] - a[1] || b[0] - a[0]);
  const claves = grupos.map(([v]) => v);
  const formas = grupos.map(([, n]) => n).join('');

  let categoria = 'alta';
  let desempate = claves;

  if (alta && esColor) {
    categoria = 'escaleraColor';
    desempate = [alta];
  } else if (formas === '41') {
    categoria = 'poker';
  } else if (formas === '32') {
    categoria = 'full';
  } else if (esColor) {
    categoria = 'color';
  } else if (alta) {
    categoria = 'escalera';
    desempate = [alta];
  } else if (formas === '311') {
    categoria = 'trio';
  } else if (formas === '221') {
    categoria = 'doble';
  } else if (formas === '2111') {
    categoria = 'pareja';
  }

  return {
    categoria,
    puntos: [orden.indexOf(categoria), ...desempate],
    nombre: nombre(categoria, desempate),
    cartas,
  };
}

export function comparar(a, b) {
  for (let i = 0; i < Math.max(a.puntos.length, b.puntos.length); i++) {
    const diferencia = (a.puntos[i] ?? 0) - (b.puntos[i] ?? 0);

    if (diferencia !== 0) {
      return diferencia;
    }
  }

  return 0;
}

export function combinaciones(lista, k) {
  if (k === 0) {
    return [[]];
  }

  if (lista.length < k) {
    return [];
  }

  const [primera, ...resto] = lista;
  const con = combinaciones(resto, k - 1).map((combo) => [primera, ...combo]);

  return [...con, ...combinaciones(resto, k)];
}

function mejorDe(grupos, variante) {
  let mejor = null;

  for (const cartas of grupos) {
    const mano = evaluar5(cartas, variante);

    if (!mejor || comparar(mano, mejor) > 0) {
      mejor = mano;
    }
  }

  return mejor;
}

// Mejor mano legal según la variante; null si aún no hay cartas suficientes
export function mejorMano(privadas, mesa, variante = 'holdem') {
  if (variante === 'omaha' || variante === 'omaha8') {
    return mejorDe(dosMasTres(privadas, mesa), variante);
  }

  return mejorDe(combinaciones([...privadas, ...mesa], 5), variante);
}

// Omaha: cada combinación de 2 privadas con 3 de la mesa
function dosMasTres(privadas, mesa) {
  return combinaciones(privadas, 2).flatMap((dos) => combinaciones(mesa, 3).map((tres) => [...dos, ...tres]));
}

// Baja Ace-to-Five con ocho o mejor: cinco valores distintos de 8 o menos; el as vale 1
export function evaluarBaja(cartas) {
  const valores = cartas.map((carta) => (valor(carta) === 14 ? 1 : valor(carta))).sort((a, b) => b - a);

  if (new Set(valores).size < 5 || valores[0] > 8) {
    return null;
  }

  return {
    puntos: valores.map((numero) => -numero),
    nombre: valores.map((numero) => (numero === 1 ? 'A' : numero)).join('-'),
    cartas,
  };
}

// Mejor baja de Omaha Hi-Lo; null si no hay ninguna que califique
export function mejorBaja(privadas, mesa) {
  let mejor = null;

  for (const cartas of dosMasTres(privadas, mesa)) {
    const baja = evaluarBaja(cartas);

    if (baja && (!mejor || comparar(baja, mejor) > 0)) {
      mejor = baja;
    }
  }

  return mejor;
}
