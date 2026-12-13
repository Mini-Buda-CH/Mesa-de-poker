# Requerimientos

## Roles

| Rol | Dispositivo | Qué hace |
|-----|-------------|----------|
| Monitor | Laptop del anfitrión | Crea la sala y configura la mesa. En la partida es un panel de control: ve lo mismo que el proyector más pausa, terminar y estado de cada asiento. Nunca ve cartas privadas. Es el anfitrión: aplica todas las reglas. |
| Proyector | Ventana que abre el monitor, en la TV o proyector | La mesa para el público: QR, clave y jugadores al inicio; después el óvalo con asientos, tablero, bote, botón, ciegas, turno y showdown, sin botones. Lee la mesa pública que guarda el monitor en el mismo navegador. |
| Jugador | Celular | Ve sus cartas privadas y decide: pasar, igualar, apostar o subir, retirarse, mostrar o tirar en el showdown. |

El anfitrión puede jugar con su propio celular como cualquier otro jugador.

## Mesa

1. De 2 a 10 jugadores. Se entra con el QR o con la clave de 5 letras. Ya empezada la partida no entra nadie nuevo.
2. Variantes: Texas Hold'em, Omaha, Omaha Hi-Lo y Short Deck (sección 9, 10, 11 y 20 de `reglas.md`).
3. Estructuras: No Limit, Pot Limit y Fixed Limit. Al elegir variante se pone su estructura típica: Hold'em y Short Deck en No Limit, Omaha en Pot Limit, Omaha Hi-Lo en Fixed Limit. Se puede cambiar.
4. Formato: torneo o cash.
5. Por defecto: stack de 10,000 y ciegas de 50/100. Opciones en el lobby: stack de 5,000, 10,000 o 20,000; ciega pequeña de 25, 50 o 100.
6. Torneo: las ciegas suben cada 5, 10 o 15 minutos (×1, ×2, ×3, ×4, ×6, ×8…). El nivel nuevo entra en la siguiente mano. Sin recompras.
7. Cash: ciegas fijas; se juegan 20, 50 manos o libre.
8. Antes opcionales: ante de ciega grande, igual a la ciega grande. En cash desde la primera mano; en torneo desde el nivel 3.

## Mano

1. Botón muerto: la ciega grande avanza siempre al siguiente asiento con fichas; la chica queda en el asiento de la grande anterior y el botón en el de la chica anterior. Si ese asiento quedó vacío, esa mano no hay ciega pequeña o el botón queda muerto.
2. Mano a mano el botón pone la ciega pequeña y habla primero antes del flop. Al quedar dos, nadie pone la grande dos veces seguidas.
3. Con ante, la ciega grande pone primero su ciega y después el ante con lo que le quede. El ante es dinero muerto: va al bote principal y no cuenta para igualar.
4. Se reparten 2 privadas (4 en Omaha y Omaha Hi-Lo) una por una desde la izquierda del botón.
5. Calles: preflop, flop (3), turn (1) y river (1). Se quema una carta antes de cada calle.
6. Preflop habla primero quien está a la izquierda de la ciega grande; después, el primero a la izquierda del botón. La ciega grande conserva su opción.
7. Turno de 30 segundos más un banco de 60 segundos por jugador para toda la partida. Al acabarse: pasar si se puede, si no retirarse. Un jugador sin señal tiene 3 segundos.
8. No Limit: subida mínima igual al último incremento completo. Pot Limit: máximo bote más dos veces lo que falta igualar. Fixed Limit: apuesta chica en preflop y flop, grande en turn y river, tope de cuatro apuestas por calle.
9. Un all-in corto no reabre la acción a quien ya actuó; varios all-in cortos que suman una subida completa sí la reabren. En Fixed Limit reabre desde la mitad de la apuesta.
10. Botes secundarios por capas de aportación. Lo que nadie igualó se devuelve.

## Showdown

1. Muestra primero el último que apostó o subió en el river. Si nadie apostó, el primero a la izquierda del botón.
2. Quien puede ganar o empatar algún bote muestra solo. Quien ya pierde decide mostrar o tirar en 10 segundos; si no decide, tira.
3. Si ya no quedan apuestas posibles porque hay all-in, todas las manos se voltean al momento y el resto del tablero sale solo, calle por calle.
4. Empates: se divide el bote; la ficha impar va al primer ganador a la izquierda del botón.
5. Omaha Hi-Lo: cada bote, también los secundarios, se parte entre la mejor alta y la mejor baja. La baja es Ace-to-Five con ocho o mejor, usando 2 privadas y 3 de la mesa. Si nadie tiene baja, la alta gana todo. La ficha impar va a la mitad alta. Quien solo empata la baja recibe un cuarto (quartering). Al decidir si muestra, cuenta que pueda ganar la alta o la baja.
6. Se muestran 6 segundos los ganadores y su mano, y sigue la siguiente.

## Fin

1. Torneo: cuando queda un solo jugador con fichas. Cash: al llegar al número de manos.
2. El anfitrión puede pulsar Terminar: la partida acaba al cerrar la mano en curso.
3. Podio: primero los que tienen fichas, por stack; después los eliminados, del último al primero.
4. Otra partida reinicia los stacks con los mismos jugadores.

## Información oculta

1. La baraja y las privadas solo existen en la memoria del monitor.
2. Cada celular recibe su propia vista: la mesa pública más sus dos o cuatro cartas.
3. El monitor, el proyector y el estado guardado en el navegador solo tienen la mesa pública.
4. En el showdown solo se hacen públicas las manos mostradas. Las tiradas nunca salen del monitor.
5. Límite conocido: como el monitor aplica las reglas, las privadas están en la memoria de esa pestaña. Evitarlo requiere póker mental criptográfico.

## Extras

- Botón con la tabla de manos de la variante en el celular.
- Animación de reparto. Respeta el movimiento reducido.
- Sonidos cortos generados en el navegador, con botón de silencio.
- Vibración en el celular cuando llega tu turno.
- Si alguien recarga la página, vuelve a su asiento. Si el monitor recarga, la mesa se reanuda con la misma clave.
- El monitor y el proyector mantienen la pantalla encendida mientras la mesa está abierta (Wake Lock, si el navegador lo permite).

## Fuera de alcance

- Stud, Razz, Draw, 2-7, Badugi y juegos mixtos.
- Antes de cada jugador, recompras y add-ons.
- Cuentas de usuario o salas persistentes en servidor.
