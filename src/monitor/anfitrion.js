// Panel del anfitrión: controla la partida y ve la mesa pública, sin cartas privadas

import { esc, logo, icono, barraTiempo, pintar, esqueleto, region } from '../comun/html.js';
import { ranking } from '../reglas/mano.js';
import { tablero, boteTexto, asiento, aviso, infoMesa, relojNivel, podio, datos } from './mesa.js';
import { botonSonido } from './monitor.js';

function mandos(estado) {
  const [nombre, texto] = estado.pausado ? ['seguir', 'Reanudar'] : ['pausa', 'Pausar'];
  const fin = estado.fase === 'fin';
  const pausa = fin ? '' : `<button class="secundario" data-accion="pausa">${icono(nombre)}${texto}</button>`;
  const terminar = fin || estado.terminar ? '' : `<button class="fantasma" data-accion="terminar">${icono('fin')}Terminar</button>`;

  return `
    ${botonSonido()}
    <button class="fantasma" data-accion="abrirProyector" title="Abrir el proyector en otra ventana">${icono('proyector')}Proyector</button>
    ${terminar}
    ${pausa}
  `;
}

function partida(raiz, ctx) {
  const { estado } = ctx;
  const pausa = estado.pausado ? `<p class="en-pausa">${icono('pausa')}En pausa</p>` : '';
  const cierre = estado.terminar ? '<p class="en-pausa">Última mano</p>' : '';

  esqueleto(raiz, 'anfitrion-partida', `
    <main class="monitor anfitrion">
      <header class="barra">
        ${logo()}
        <p class="clave-mini" data-region="clave"></p>
        <div class="mandos" data-region="mandos"></div>
      </header>
      <section class="tarjeta anfitrion-mesa">
        <div class="anfitrion-fase">
          <h1 class="titulo-carta" data-region="aviso"></h1>
          <p class="tenue datos" data-region="info"></p>
          <p class="tenue" data-reloj data-region="reloj"></p>
        </div>
        <div class="anfitrion-tablero">
          <div data-region="tablero"></div>
          <p class="bote" data-region="bote"></p>
        </div>
        <div class="anfitrion-tiempo" data-region="tiempo"></div>
      </section>
      <ul class="asientos asientos-panel" data-region="asientos"></ul>
    </main>
  `);

  pintar(region(raiz, 'clave'), `Sala <strong>${esc(estado.codigo)}</strong>`);
  pintar(region(raiz, 'mandos'), mandos(estado));
  pintar(region(raiz, 'aviso'), `${aviso(estado)}${pausa}${cierre}`);
  pintar(region(raiz, 'info'), datos(infoMesa(estado)));
  pintar(region(raiz, 'reloj'), relojNivel(estado, ctx.ahora));
  pintar(region(raiz, 'tablero'), tablero(estado));
  pintar(region(raiz, 'bote'), boteTexto(estado));
  pintar(region(raiz, 'tiempo'), barraTiempo(estado, ctx.ahora));
  pintar(region(raiz, 'asientos'), estado.jugadores.map((jugador) => asiento(estado, jugador)).join(''));
}

function cierre(raiz, ctx) {
  const { estado } = ctx;

  esqueleto(raiz, 'anfitrion-cierre', `
    <main class="monitor anfitrion">
      <header class="barra">
        ${logo()}
        <p class="clave-mini" data-region="clave"></p>
        <div class="mandos" data-region="mandos"></div>
      </header>
      <section class="tarjeta resultado">
        <h1 class="titulo">Fin de la partida</h1>
        <p class="cuerpo" data-region="manos"></p>
        <div data-region="podio"></div>
        <div class="acciones fila">
          <button class="fantasma grande" data-accion="salir">${icono('salir')}Cerrar mesa</button>
          <button class="primario grande" data-accion="otraPartida">Otra partida</button>
        </div>
      </section>
    </main>
  `);

  pintar(region(raiz, 'clave'), `Sala <strong>${esc(estado.codigo)}</strong>`);
  pintar(region(raiz, 'mandos'), mandos(estado));
  pintar(region(raiz, 'manos'), `Se jugaron ${estado.mano} manos.`);
  pintar(region(raiz, 'podio'), podio(ranking(estado)));
}

export function montarAnfitrion(raiz, ctx) {
  (ctx.estado.fase === 'fin' ? cierre : partida)(raiz, ctx);
}
