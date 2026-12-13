// Punto de entrada: une la red, las reglas y las vistas

import QRCode from 'qrcode';

import { aplicar, crearPartida, publico } from './reglas/mano.js';
import { abrirSala, unirse, nuevoCodigo, codigoValido } from './red/red.js';
import { COLORES, reiniciarReparto } from './comun/html.js';
import { despertarAudio, alternarSilencio } from './comun/sonido.js';
import { efectos } from './comun/efectos.js';
import { mantenerEncendida } from './comun/pantalla.js';
import { montarInicio } from './inicio/inicio.js';
import { montarMonitor } from './monitor/monitor.js';
import { montarJugador } from './jugador/jugador.js';
import { relojNivel } from './monitor/mesa.js';

const DOCE_HORAS = 12 * 3600 * 1000;

const ACCIONES_JUGADOR = ['pasar', 'igualar', 'subir', 'retirarse', 'mostrar', 'color'];

// Textos que ve el usuario
const TEXTOS = {
  claveMala: 'La clave tiene 5 letras, como aparece en la pantalla',
  sinSala: 'No encuentro esa sala. Revisa la clave',
  conectando: 'Conectando con la mesa',
  salirMonitor: 'Si sales se cierra la mesa para todos. ¿Salir?',
  terminar: 'La partida termina al cerrar esta mano. ¿Terminar?',
};

const raiz = document.getElementById('app');

const avisos = document.getElementById('avisos');

// Almacenamiento: si el navegador lo bloquea, el juego sigue sin guardar
function leer(clave, almacen = localStorage) {
  try {
    return JSON.parse(almacen.getItem(clave));
  } catch {
    return null;
  }
}

function guardar(clave, valor, almacen = localStorage) {
  try {
    almacen.setItem(clave, JSON.stringify(valor));
  } catch {
    // Sin almacenamiento disponible
  }
}

function borrar(clave, almacen = localStorage) {
  try {
    almacen.removeItem(clave);
  } catch {
    // Sin almacenamiento disponible
  }
}

const yo = leer('poker.yo') ?? {
  id: crypto.randomUUID(),
  nombre: '',
  color: COLORES[Math.floor(Math.random() * COLORES.length)],
};

const app = {
  pantalla: 'portada',
  rol: 'jugador',
  codigo: '',
  estado: null,
  visible: null,
  red: null,
  conexiones: new Map(),
  qr: '',
  desfase: 0,
  temporizador: null,
  proyectando: false,
  monto: null,
  claveTurno: '',
};

function ahora() {
  return Date.now() + app.desfase;
}

function avisar(texto) {
  avisos.textContent = texto;
  clearTimeout(avisar.espera);

  avisar.espera = setTimeout(() => {
    avisos.textContent = '';
  }, 3200);
}

function urlUnirse(codigo) {
  return `${location.origin}${location.pathname}?sala=${codigo}`;
}

function token(nombre) {
  return getComputedStyle(document.documentElement).getPropertyValue(nombre).trim();
}

// Cambia lo que se ve y dispara sonidos o vibración
function mostrar(visible) {
  const anterior = app.visible;
  const claveTurno = visible ? `${visible.mano}-${visible.calle}-${visible.turno}-${visible.apuestaMax}` : '';

  // El monto elegido vale solo para este turno
  if (claveTurno !== app.claveTurno) {
    app.claveTurno = claveTurno;
    app.monto = null;
  }

  app.visible = visible;
  efectos(anterior, visible, app.rol, yo.id);
  pintarTodo();
}

// Monitor: es el anfitrión y el único que aplica las reglas

function programarTiempo() {
  clearTimeout(app.temporizador);

  if (!app.estado.siguienteEn) {
    return;
  }

  const espera = Math.max(0, app.estado.siguienteEn - Date.now());

  app.temporizador = setTimeout(() => despachar({ tipo: 'tiempo' }), espera + 50);
}

function despachar(accion) {
  const { estado, error } = aplicar(app.estado, accion, Date.now());

  if (error) {
    return error;
  }

  const visible = publico(estado);

  app.estado = estado;

  // Copia completa solo en esta pestaña para reanudar; el proyector lee la pública
  guardar('poker.monitor', { codigo: app.codigo, estado, guardadoEn: Date.now() }, sessionStorage);
  guardar('poker.mesa', visible);

  enviarATodos();
  programarTiempo();
  mostrar(visible);

  return null;
}

// Cada celular recibe la mesa pública más sus propias cartas
function enviarA(clave) {
  const conexion = app.conexiones.get(clave);

  if (conexion) {
    app.red.enviar(clave, { t: 'estado', estado: publico(app.estado, conexion.id), ahora: Date.now() });
  }
}

function enviarATodos() {
  for (const clave of app.conexiones.keys()) {
    enviarA(clave);
  }
}

function alMensajeMonitor(clave, mensaje) {
  if (!mensaje || typeof mensaje !== 'object') {
    return;
  }

  if (mensaje.t === 'hola') {
    const id = String(mensaje.id ?? '').slice(0, 64);

    if (!id) {
      return;
    }

    app.conexiones.set(clave, { id });

    const error = despachar({ tipo: 'unir', id, nombre: mensaje.nombre, color: mensaje.color });

    if (error) {
      app.red.enviar(clave, { t: 'error', texto: error, fatal: true });
      return;
    }

    enviarA(clave);
    return;
  }

  const conexion = app.conexiones.get(clave);
  const accion = mensaje.accion;

  if (mensaje.t !== 'accion' || !conexion || !accion || !ACCIONES_JUGADOR.includes(accion.tipo)) {
    return;
  }

  // El id siempre sale de la conexión, nunca del mensaje
  const error = despachar({
    tipo: accion.tipo,
    monto: Number(accion.monto),
    si: Boolean(accion.si),
    color: accion.color,
    id: conexion.id,
  });

  if (error) {
    app.red.enviar(clave, { t: 'error', texto: error });
  }
}

function alCerrarMonitor(clave) {
  const conexion = app.conexiones.get(clave);

  app.conexiones.delete(clave);

  const sigue = [...app.conexiones.values()].some((otra) => otra.id === conexion?.id);

  if (conexion && !sigue) {
    despachar({ tipo: 'salir', id: conexion.id });
  }
}

function generarQr(codigo) {
  const colores = {
    dark: token('--color-fondo'),
    light: token('--color-texto'),
  };

  QRCode.toString(urlUnirse(codigo), { type: 'svg', margin: 1, color: colores }).then((svg) => {
    app.qr = svg;
    pintarTodo();
  });
}

// Proyector: otra ventana del mismo navegador que solo lee la mesa pública
function abrirProyector(codigo) {
  app.rol = 'proyector';
  app.codigo = codigo;
  app.pantalla = 'sala';
  app.proyectando = true;
  app.visible = leer('poker.mesa');

  generarQr(codigo);
  mantenerEncendida(true);

  window.addEventListener('storage', (evento) => {
    if (evento.key === 'poker.mesa') {
      mostrar(leer('poker.mesa'));
    }
  });

  const velo = document.createElement('button');

  velo.className = 'velo';
  velo.textContent = 'Toca para pantalla completa';

  velo.addEventListener('click', () => {
    despertarAudio();
    document.documentElement.requestFullscreen?.().catch(() => {});
    velo.remove();
  });

  document.body.append(velo);
  pintarTodo();
}

function crearSala(codigo, estadoGuardado) {
  app.rol = 'monitor';
  app.codigo = codigo;
  app.pantalla = 'sala';
  app.estado = estadoGuardado ?? crearPartida(codigo);

  // Tras recargar nadie está conectado hasta que vuelva a saludar
  for (const jugador of app.estado.jugadores) {
    jugador.conectado = false;
  }

  history.replaceState(null, '', `?monitor=${codigo}`);
  generarQr(codigo);
  mantenerEncendida(true);

  app.red = abrirSala(codigo, {
    alAbrir: () => pintarTodo(),
    alError: avisar,
    alMensaje: alMensajeMonitor,
    alCerrar: alCerrarMonitor,
  });

  // Reanuda el tiempo que corría antes de recargar
  despachar({ tipo: 'tiempo' });
}

// Cliente: jugador

function entrar(codigo) {
  app.rol = 'jugador';
  app.codigo = codigo;
  app.pantalla = 'sala';
  app.visible = null;

  guardar('poker.sala', { codigo }, sessionStorage);
  history.replaceState(null, '', `?sala=${codigo}`);

  app.red = unirse(codigo, {
    alAbrir: () => {
      app.red.enviar({ t: 'hola', ...yo });
    },

    alEstado: (estadoRed) => {
      if (estadoRed === 'sin-sala') {
        avisar(TEXTOS.sinSala);
      }
    },

    alMensaje: (mensaje) => {
      if (mensaje?.t === 'estado') {
        app.desfase = mensaje.ahora - Date.now();
        mostrar(mensaje.estado);
        return;
      }

      if (mensaje?.t === 'error' && mensaje.fatal) {
        salir();
        app.codigo = codigo;
        app.pantalla = 'perfil';
        pintarTodo();
        avisar(mensaje.texto);
        return;
      }

      if (mensaje?.t === 'error') {
        avisar(mensaje.texto);
      }
    },
  });

  pintarTodo();
}

// El monitor aplica la acción; el jugador la envía
function actuar(accion) {
  if (app.rol !== 'monitor') {
    app.red?.enviar({ t: 'accion', accion });
    return;
  }

  const error = despachar(accion);

  if (error) {
    avisar(error);
  }
}

function salir() {
  app.red?.cerrar();
  mantenerEncendida(false);
  clearTimeout(app.temporizador);

  if (app.rol === 'monitor') {
    borrar('poker.monitor', sessionStorage);
    borrar('poker.mesa');
  }

  borrar('poker.sala', sessionStorage);
  history.replaceState(null, '', location.pathname);

  app.red = null;
  app.estado = null;
  app.visible = null;
  app.conexiones.clear();
  app.qr = '';
  app.proyectando = false;
  app.pantalla = 'portada';
  app.rol = 'jugador';
  pintarTodo();
}

function pintarTodo() {
  reiniciarReparto();

  if (app.pantalla !== 'sala') {
    montarInicio(raiz, {
      pantalla: app.pantalla,
      codigo: app.codigo,
      yo,
    });
    return;
  }

  if (!app.visible) {
    raiz.dataset.vista = 'espera';
    raiz.innerHTML = `<main class="inicio"><p class="cuerpo">${TEXTOS.conectando}.</p></main>`;
    return;
  }

  const ctx = {
    estado: app.visible,
    yo,
    qr: app.qr,
    urlUnirse: urlUnirse(app.codigo),
    ahora: ahora(),
    proyectando: app.proyectando,
    monto: app.monto,
  };

  if (app.rol === 'jugador') {
    montarJugador(raiz, ctx);
  } else {
    montarMonitor(raiz, ctx);
  }
}

// Eventos

function alClic(evento) {
  const boton = evento.target.closest('[data-accion]');

  despertarAudio();

  if (!boton || boton.disabled) {
    return;
  }

  const { accion, valor } = boton.dataset;

  if (accion === 'crear') {
    crearSala(nuevoCodigo());
  } else if (accion === 'volver') {
    app.pantalla = 'portada';
    history.replaceState(null, '', location.pathname);
    pintarTodo();
  } else if (accion === 'color') {
    yo.color = valor;
    guardar('poker.yo', yo);

    if (app.pantalla === 'sala') {
      actuar({ tipo: 'color', color: valor });
    }

    pintarTodo();
  } else if (accion === 'salir') {
    if (app.rol !== 'monitor' || confirm(TEXTOS.salirMonitor)) {
      salir();
    }
  } else if (accion === 'abrirProyector') {
    window.open(`?proyector=${app.codigo}`, 'proyector');
  } else if (accion === 'sonido') {
    alternarSilencio();
    pintarTodo();
  } else if (accion === 'configurar') {
    actuar({ tipo: 'configurar', [boton.dataset.clave]: JSON.parse(valor) });
  } else if (accion === 'pausa') {
    actuar({ tipo: 'pausa', pausado: !app.visible.pausado });
  } else if (accion === 'terminar') {
    if (confirm(TEXTOS.terminar)) {
      actuar({ tipo: 'terminar' });
    }
  } else if (accion === 'menos' || accion === 'mas' || accion === 'maximo') {
    moverMonto(accion);
  } else if (accion === 'subir') {
    actuar({ tipo: 'subir', monto: Number(valor) });
  } else if (accion === 'mostrar') {
    actuar({ tipo: 'mostrar', si: valor === 'si' });
  } else if (accion === 'tabla') {
    document.getElementById('tabla')?.showModal();
  } else if (accion === 'cerrarTabla') {
    document.getElementById('tabla')?.close();
  } else {
    actuar({ tipo: accion });
  }
}

// Botones junto al deslizador: una ciega grande menos, más o el máximo
function moverMonto(accion) {
  const deslizador = raiz.querySelector('[data-monto]');

  if (!deslizador) {
    return;
  }

  const minimo = Number(deslizador.min);
  const maximo = Number(deslizador.max);
  const paso = app.visible.ciegas.grande;
  const actual = app.monto ?? minimo;

  if (accion === 'maximo') {
    app.monto = maximo;
  } else {
    app.monto = Math.min(maximo, Math.max(minimo, actual + (accion === 'mas' ? paso : -paso)));
  }

  pintarTodo();
}

// Mientras se arrastra no se repinta: solo cambia el texto del botón
function alDeslizar(evento) {
  if (!evento.target.matches('[data-monto]')) {
    return;
  }

  app.monto = Number(evento.target.value);

  const boton = raiz.querySelector('[data-accion="subir"]');

  boton.dataset.valor = app.monto;
  boton.querySelector('[data-texto-monto]').textContent = app.monto.toLocaleString('es-MX');
}

function alEnviar(evento) {
  const formulario = evento.target.closest('[data-formulario]');

  if (!formulario) {
    return;
  }

  evento.preventDefault();

  if (formulario.dataset.formulario === 'unirse') {
    const codigo = formulario.codigo.value.trim().toUpperCase();

    if (!codigoValido(codigo)) {
      avisar(TEXTOS.claveMala);
      return;
    }

    app.codigo = codigo;
    app.pantalla = 'perfil';
    history.replaceState(null, '', `?sala=${codigo}`);
    pintarTodo();
    return;
  }

  yo.nombre = formulario.nombre.value.trim();
  guardar('poker.yo', yo);
  entrar(app.codigo);
}

raiz.addEventListener('click', alClic);
raiz.addEventListener('submit', alEnviar);
raiz.addEventListener('input', alDeslizar);

// Reloj del nivel en el monitor y el proyector
setInterval(() => {
  const reloj = raiz.querySelector('[data-reloj]');

  if (reloj && app.visible && app.visible.fase !== 'lobby') {
    reloj.textContent = relojNivel(app.visible, ahora());
  }
}, 1000);

// Arranque: reanuda el monitor o la sala si se recargó la página

function arrancar() {
  const parametros = new URLSearchParams(location.search);
  const monitor = parametros.get('monitor');
  const proyector = parametros.get('proyector');
  const sala = (parametros.get('sala') ?? '').toUpperCase();
  const guardado = leer('poker.monitor', sessionStorage);
  const sesion = leer('poker.sala', sessionStorage);

  if (codigoValido(proyector ?? '')) {
    abrirProyector(proyector);
    return;
  }

  if (monitor && guardado?.codigo === monitor && Date.now() - guardado.guardadoEn < DOCE_HORAS) {
    crearSala(monitor, guardado.estado);
    return;
  }

  if (codigoValido(sala) && sesion?.codigo === sala) {
    entrar(sala);
    return;
  }

  if (codigoValido(sala)) {
    app.codigo = sala;
    app.pantalla = 'perfil';
  }

  pintarTodo();
}

arrancar();

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
