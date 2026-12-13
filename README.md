# Póker

Mesa de póker multijugador por salas. La mesa va en la pantalla grande y cada celular es un asiento con sus fichas y sus cartas privadas. Funciona entre navegadores con P2P (WebRTC por PeerJS), sin servidor propio.

## Cómo se juega

1. En la laptop: **Crear sala**. Aparece un QR y una clave de 5 letras. Elige variante (Texas Hold'em, Omaha, Omaha Hi-Lo o Short Deck), apuestas (No Limit, Pot Limit o Fixed Limit), formato (torneo o cash), stack, ciegas y si hay ante de ciega grande.
2. **Proyector** abre otra ventana para la TV o proyector. La ventana del monitor queda como panel del anfitrión: pausa, tiempo y terminar. Las dos mantienen la pantalla encendida. El monitor no ve cartas privadas, así que el anfitrión puede jugar desde su celular.
3. Cada persona escanea el QR (o escribe la clave), pone su nombre y elige color. De 2 a 10 jugadores.
4. En su turno cada quien tiene 30 segundos y un banco de 60 segundos para toda la partida: retirarse, pasar, igualar, apostar o subir con el deslizador. El botón de la tabla muestra el orden de manos de la variante.
5. En el showdown muestra primero el último agresor; quien ya pierde puede tirar sus cartas. Con todos all-in las cartas se voltean solas.
6. Torneo: las ciegas suben cada nivel y quien se queda sin fichas queda eliminado; la ciega grande sigue avanzando de asiento (botón muerto). Cash: ciegas fijas y un número de manos. Al final, podio por fichas.

Detalle completo en [docs/requerimientos.md](docs/requerimientos.md) y reglas en [docs/reglas.md](docs/reglas.md).

## Tecnologías

- HTML, CSS y JavaScript con módulos nativos. Sin compilación.
- [PeerJS](https://peerjs.com/) para la conexión P2P y [qrcode](https://www.npmjs.com/package/qrcode) para el QR, cargados desde jsDelivr con el import map de `index.html`.
- Sonidos con Web Audio, sin archivos.

## Estructura

```
index.html                 página única
manifest.webmanifest       instalación como app
sw.js                      caché sin conexión
assets/cartas/             52 cartas y el reverso
assets/logo/               logos e íconos
src/
  main.js                  une red, reglas y vistas
  reglas/config.js         variantes, estructuras, niveles y tiempos
  reglas/evaluar.js        mejor mano de 5, Omaha 2+3, baja de Omaha Hi-Lo y Short Deck
  reglas/apuestas.js       mínimos y máximos NL, PL y FL
  reglas/botes.js          bote principal y secundarios
  reglas/mano.js           la partida completa (funciones puras)
  mazo/                    baraja y barajar
  red/red.js               conexión P2P
  comun/                   HTML, sonido y efectos compartidos
  inicio/ monitor/ jugador/   una vista por carpeta
  estilos/                 tokens, base, componentes y mesa
docs/                      requerimientos y reglas
```

Para cambiar tiempos, stack, ciegas o niveles, edita `src/reglas/config.js`.

## Información oculta

Cada celular recibe solo sus propias cartas; el proyector y el monitor reciben la mesa sin privadas. Límite conocido: el navegador del anfitrión aplica las reglas, así que las cartas de todos viven en la memoria de esa pestaña y se podrían ver con las herramientas de desarrollo. Evitarlo requiere póker mental criptográfico y queda fuera de alcance.

## Licencia

MIT. Ver [LICENSE](LICENSE).
