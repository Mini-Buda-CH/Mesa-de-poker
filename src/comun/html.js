// Ayudas para armar HTML de las vistas

import { imagen, nombreCarta, REVERSO } from '../mazo/cartas.js';

// Colores de jugador: el valor real vive en tokens.css
export const COLORES = ['verde', 'cielo', 'naranja', 'rojo', 'rosa', 'lila', 'amarillo', 'blanco', 'turquesa', 'coral'];

// Nombres de variante, estructura y calle
export const VARIANTES = {
  holdem: "Texas Hold'em",
  omaha: 'Omaha',
  omaha8: 'Omaha Hi-Lo',
  corta: 'Short Deck',
};

export const ESTRUCTURAS = {
  nl: 'No Limit',
  pl: 'Pot Limit',
  fl: 'Fixed Limit',
};

export const CALLES = {
  preflop: 'Preflop',
  flop: 'Flop',
  turn: 'Turn',
  river: 'River',
};

export function esc(valor) {
  return String(valor ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

export function fichas(cantidad) {
  return Number(cantidad ?? 0).toLocaleString('es-MX');
}

export function colorJugador(color) {
  const nombre = COLORES.includes(color) ? color : 'blanco';

  return `style="--color-ficha: var(--jugador-${nombre})"`;
}

export function logo(clase = '') {
  return `<img class="logo ${clase}" src="assets/logo/logo-blanco.png" alt="Mini Buda" />`;
}

// Iconos en trazo, sin emojis
const TRAZOS = {
  pausa: '<path d="M8 5v14M16 5v14"/>',
  seguir: '<path d="M7 5l12 7-12 7z"/>',
  salir: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  proyector: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
  sonido: '<path d="M11 5L6 9H3v6h3l5 4zM15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>',
  silencio: '<path d="M11 5L6 9H3v6h3l5 4zM22 9l-6 6M16 9l6 6"/>',
  fin: '<path d="M4 4h16v16H4z"/>',
  tabla: '<path d="M4 5h16M4 10h16M4 15h16M4 20h10"/>',
  cerrar: '<path d="M6 6l12 12M18 6L6 18"/>',
  reloj: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
};

export function icono(nombre) {
  return `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${TRAZOS[nombre]}</svg>`;
}

// Cartas que esta ventana ya mostró: solo las nuevas se animan
const vistas = new Set();

let enCola = 0;

export function reiniciarReparto() {
  enCola = 0;
}

export function carta(id, clave, resaltada = false) {
  const nueva = !vistas.has(clave);
  const estilo = nueva ? `style="animation-delay: ${enCola++ * 90}ms"` : '';
  const clases = ['carta', nueva ? 'nueva' : '', resaltada ? 'resaltada' : ''].filter(Boolean).join(' ');

  vistas.add(clave);

  if (!id) {
    return `<img class="${clases}" src="${REVERSO}" alt="Carta oculta" ${estilo} />`;
  }

  return `<img class="${clases}" src="${imagen(id)}" alt="${esc(nombreCarta(id))}" ${estilo} />`;
}

// Fila de cartas; la clave identifica cada carta en la mesa
export function cartas(lista, prefijo, resaltadas = []) {
  const imagenes = lista.map((id, i) => carta(id, `${prefijo}-${i}-${id ?? 'oculta'}`, resaltadas.includes(id)));

  return `<div class="cartas" style="--n: ${lista.length}">${imagenes.join('')}</div>`;
}

// Barra que se consume hasta la siguiente espera
export function barraTiempo(estado, ahora) {
  if (!estado.siguienteEn || !estado.espera) {
    return '';
  }

  const total = estado.espera;
  const pasado = Math.max(0, total - (estado.siguienteEn - ahora));
  const clase = estado.enBanco ? 'tiempo banco' : 'tiempo';

  return `<div class="${clase}" aria-hidden="true"><span style="animation-duration: ${total}ms; animation-delay: -${pasado}ms"></span></div>`;
}

// Solo repinta si el HTML cambió, para no cortar animaciones
const ultimo = new WeakMap();

export function pintar(elemento, html) {
  if (!elemento || ultimo.get(elemento) === html) {
    return;
  }

  ultimo.set(elemento, html);
  elemento.innerHTML = html;
}

export function esqueleto(raiz, nombre, html) {
  if (raiz.dataset.vista === nombre) {
    return;
  }

  raiz.dataset.vista = nombre;
  raiz.innerHTML = html;
}

export function region(raiz, clave) {
  return raiz.querySelector(`[data-region="${clave}"]`);
}
