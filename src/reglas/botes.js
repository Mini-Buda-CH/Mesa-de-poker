// Bote principal y secundarios por capas de aportación

// Capas entre niveles de aportación; lo que nadie igualó se devuelve
export function formarBotes(jugadores) {
  const niveles = [...new Set(jugadores.map((jugador) => jugador.total).filter((total) => total > 0))].sort((a, b) => a - b);
  const botes = [];
  const devoluciones = {};

  let anterior = 0;

  for (const nivel of niveles) {
    const aportan = jugadores.filter((jugador) => jugador.total > anterior);
    const monto = aportan.reduce((suma, jugador) => suma + Math.min(jugador.total, nivel) - anterior, 0);
    const elegibles = aportan.filter((jugador) => jugador.total >= nivel && jugador.estado !== 'retirado').map((jugador) => jugador.id);

    anterior = nivel;

    if (aportan.length === 1 && elegibles.length === 1) {
      devoluciones[elegibles[0]] = monto;
      continue;
    }

    const ultimo = botes[botes.length - 1];

    // Dinero muerto o los mismos elegibles: se suma al bote anterior
    if (ultimo && (elegibles.length === 0 || ultimo.elegibles.join() === elegibles.join())) {
      ultimo.monto += monto;
      continue;
    }

    botes.push({ monto, elegibles });
  }

  return { botes, devoluciones };
}

// Reparte un bote; la ficha impar va al primer ganador a la izquierda del botón
export function repartir(monto, ganadores, orden) {
  const ordenados = orden.filter((id) => ganadores.includes(id));
  const parte = Math.floor(monto / ordenados.length);
  const resto = monto - parte * ordenados.length;
  const pagos = {};

  ordenados.forEach((id, i) => {
    pagos[id] = parte + (i < resto ? 1 : 0);
  });

  return pagos;
}
