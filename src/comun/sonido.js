// Sonidos cortos con Web Audio, sin archivos

const CLAVE = 'poker.silencio';

// Notas de cada sonido: frecuencia, inicio y duración en segundos
const SONIDOS = {
  carta: [[1800, 0, 0.03]],
  ficha: [[1200, 0, 0.05], [1600, 0.06, 0.05]],
  turno: [[660, 0, 0.12], [880, 0.14, 0.16]],
  gana: [[523, 0, 0.12], [659, 0.12, 0.12], [784, 0.24, 0.22]],
  pierde: [[330, 0, 0.18], [247, 0.2, 0.28]],
};

let contexto = null;

export function silenciado() {
  try {
    return localStorage.getItem(CLAVE) === '1';
  } catch {
    return false;
  }
}

export function alternarSilencio() {
  try {
    localStorage.setItem(CLAVE, silenciado() ? '0' : '1');
  } catch {
    // Sin almacenamiento disponible
  }
}

// El navegador solo permite audio después de un toque
export function despertarAudio() {
  contexto ??= new AudioContext();
  contexto.resume().catch(() => {});
}

export function sonar(nombre) {
  if (!contexto || silenciado() || !SONIDOS[nombre]) {
    return;
  }

  const ahora = contexto.currentTime;

  for (const [frecuencia, inicio, duracion] of SONIDOS[nombre]) {
    const oscilador = contexto.createOscillator();
    const volumen = contexto.createGain();

    oscilador.type = nombre === 'carta' ? 'triangle' : 'sine';
    oscilador.frequency.value = frecuencia;
    volumen.gain.setValueAtTime(0.18, ahora + inicio);
    volumen.gain.exponentialRampToValueAtTime(0.001, ahora + inicio + duracion);
    oscilador.connect(volumen).connect(contexto.destination);
    oscilador.start(ahora + inicio);
    oscilador.stop(ahora + inicio + duracion + 0.02);
  }
}

export function vibrar() {
  navigator.vibrate?.([120, 60, 120]);
}
