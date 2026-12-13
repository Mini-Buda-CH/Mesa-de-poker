// Mantiene encendida la pantalla del monitor y del proyector mientras la mesa está abierta

let candado = null;

let activo = false;

async function pedir() {
  if (!activo || candado || document.visibilityState !== 'visible' || !('wakeLock' in navigator)) {
    return;
  }

  try {
    candado = await navigator.wakeLock.request('screen');

    candado.addEventListener('release', () => {
      candado = null;
    });
  } catch {
    // El navegador puede negarlo, por ejemplo con batería baja; la mesa sigue igual
    candado = null;
  }
}

export function mantenerEncendida(encender) {
  activo = encender;

  if (encender) {
    pedir();
    return;
  }

  candado?.release();
  candado = null;
}

// El navegador suelta el candado al ocultar la pestaña; se pide otra vez al volver
document.addEventListener('visibilitychange', pedir);
