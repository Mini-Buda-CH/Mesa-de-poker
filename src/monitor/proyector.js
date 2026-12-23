// Pantalla grande para el público: la mesa ovalada, sin botones

import { esc, logo, icono, barraTiempo, pintar, esqueleto, region } from '../comun/html.js';
import { ranking } from '../reglas/mano.js';
import { tablero, boteTexto, asiento, aviso, infoMesa, relojNivel, podio, datos } from './mesa.js';

// Lugar de cada asiento alrededor del óvalo, empezando abajo al centro
function lugar(i, total) {
  const angulo = Math.PI / 2 + (i * 2 * Math.PI) / total;
  const x = 50 + 40 * Math.cos(angulo);
  const y = 50 + 36 * Math.sin(angulo);

  return `; left: ${x.toFixed(2)}%; top: ${y.toFixed(2)}%`;
}

function mesa(raiz, ctx) {
  const { estado } = ctx;
  const pausa = estado.pausado ? `<p class="en-pausa">${icono('pausa')}En pausa</p>` : '';

  esqueleto(raiz, 'proyector-mesa', `
    <main class="proyector-mesa">
      <header class="marca">
        ${logo()}
        <p class="marca-nombre">Póker</p>
        <p class="marca-sala datos" data-region="info"></p>
        <p class="marca-reloj" data-reloj data-region="reloj"></p>
      </header>
      <section class="ovalo">
        <div class="pano">
          <div class="pano-centro">
            <p class="bote bote-grande" data-region="bote"></p>
            <div data-region="tablero"></div>
            <h1 class="titulo-carta" data-region="aviso"></h1>
            <div class="pano-tiempo" data-region="tiempo"></div>
          </div>
        </div>
        <ul class="asientos asientos-ovalo" data-region="asientos"></ul>
      </section>
    </main>
  `);

  const total = estado.jugadores.length;

  raiz.querySelector('.ovalo').dataset.asientos = total > 6 ? 'muchos' : 'pocos';
  raiz.querySelector('.ovalo').dataset.variante = estado.config.variante;

  pintar(region(raiz, 'info'), datos([`Sala ${esc(estado.codigo)}`, ...infoMesa(estado)]));
  pintar(region(raiz, 'reloj'), relojNivel(estado, ctx.ahora));
  pintar(region(raiz, 'bote'), boteTexto(estado));
  pintar(region(raiz, 'tablero'), tablero(estado));
  pintar(region(raiz, 'aviso'), `${aviso(estado)}${pausa}`);
  pintar(region(raiz, 'tiempo'), barraTiempo(estado, ctx.ahora));
  pintar(region(raiz, 'asientos'), estado.jugadores.map((jugador, i) => asiento(estado, jugador, lugar(i, total))).join(''));
}

function fin(raiz, ctx) {
  const { estado } = ctx;
  const lista = ranking(estado);

  esqueleto(raiz, 'proyector-fin', `
    <main class="proyector-mesa">
      <header class="marca">
        ${logo()}
        <p class="marca-nombre">Póker</p>
        <p class="marca-sala" data-region="sala"></p>
      </header>
      <section class="tarjeta resultado">
        <h1 class="titulo" data-region="ganador"></h1>
        <div data-region="podio"></div>
      </section>
    </main>
  `);

  pintar(region(raiz, 'sala'), `Sala ${esc(estado.codigo)}`);
  pintar(region(raiz, 'ganador'), lista.length > 0 ? `Gana ${esc(lista[0].nombre)}` : 'Fin de la partida');
  pintar(region(raiz, 'podio'), podio(lista));
}

export function montarProyector(raiz, ctx) {
  (ctx.estado.fase === 'fin' ? fin : mesa)(raiz, ctx);
}
