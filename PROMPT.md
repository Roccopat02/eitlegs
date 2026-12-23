# Eitlegs: prompt del proyecto

Quiero que construyas conmigo **Eitlegs**, una webapp de solitario Spider con un estilo moderno, de mesa de madera y naipes clásicos. Es un proyecto personal para mi portfolio. Sé HTML, CSS y JavaScript, pero es mi primera vez con React, así que explicame brevemente los conceptos nuevos cuando aparezcan.

## Tecnología

- React con Vite, en JavaScript (sin TypeScript).
- CSS puro con variables. Sin Tailwind ni librerías de componentes.
- Sin backend. Todo se guarda en `localStorage`.
- Vitest para probar las reglas del juego.
- No agregues otras dependencias sin preguntarme antes.

## Reglas del juego

- 104 cartas (dos mazos) y 10 columnas.
- Reparto inicial de 54 cartas: 6 en las primeras 4 columnas y 5 en las otras 6. Solo la última de cada columna queda boca arriba.
- Las 50 restantes forman el mazo: 5 repartos de 10 cartas, una boca arriba por columna.
- No se puede repartir si hay alguna columna vacía. En ese caso, mostrar un aviso. Excepción: si en la mesa quedan menos de 10 cartas, se puede repartir igual, para no quedar trabado.
- Una carta se apoya sobre otra de valor inmediatamente superior, de cualquier palo. Sobre un as no va nada.
- Se mueve un grupo solo si es una escalera descendente del mismo palo que llega hasta el final de la columna.
- En una columna vacía entra cualquier carta o grupo válido.
- Si queda descubierta una carta boca abajo, se da vuelta sola.
- Una escalera completa de rey a as del mismo palo se retira sola del tablero.
- Se gana al retirar las 8 escaleras.

Dificultades, a elegir al empezar una partida:

| Dificultad | Palos | Copias de cada palo |
|---|---|---|
| Fácil | Picas | 8 |
| Media | Picas y corazones | 4 |
| Difícil | Los cuatro | 2 |

Puntaje: empieza en 500, resta 1 por movimiento y por deshacer, y suma 100 por escalera completa. Repartir no cambia el puntaje. Nunca baja de 0.

## Cómo se mueven las cartas

Hay solo dos formas:

1. **Arrastrar y soltar**, con mouse o con el dedo. El grupo entero sigue al puntero. Si el destino no es válido, vuelve a su lugar.
2. **Tocar y tocar.** El primer toque resalta la carta y el grupo que se movería con ella. El segundo, sobre la columna de destino, hace el movimiento.
   - Tocar la misma carta o el fondo cancela la selección.
   - Si el destino no es válido y ahí se tocó una carta que se puede mover, la selección pasa a esa carta.
   - Si no es válido y no se puede mover, un temblor corto lo indica y la selección se mantiene.

**El juego nunca elige una jugada por mí.** No quiero movimientos automáticos con un toque o doble clic, ni pistas, ni autocompletar. Lo único automático es dar vuelta cartas y retirar escaleras completas.

Usá Pointer Events, no la API de drag and drop de HTML5, porque esa no funciona bien en celulares. Diferenciá un toque de un arrastre con un umbral de unos 6 px, y evitá que la página se desplace mientras arrastro.

## Estilo: "Moderno"

El juego tiene un único estilo, "Moderno". (Antes había 4 estilos retro con un selector; se reemplazaron por este.)

### Cartas

- Mazo SVG de RevK, licencia CC0: https://www.me.uk/cards/ (código en https://codeberg.org/RevK/SVG-playing-cards). Incluido en el proyecto, con origen y licencia anotados.
- Mazo estándar, con el as de picas liso ("Plain"), sin QR ni dirección web.
- Las figuras van en rojo, amarillo y negro: el azul de las figuras y de sus líneas se cambia por negro.
- SVG optimizados. En celular las cartas muestran solo valor y palo, grandes.
- Dorso original, con trama fina y borde blanco.
- Los cuatro palos se distinguen siempre por su forma, no solo por el color.

### Mesa

- Madera con veta realista y discreta, y luz suave desde arriba. Si se usan texturas, que sean CC0.
- Sombras suaves, que crecen al levantar una carta.

### Personalización

- Mesa: ébano (por defecto), nogal, roble y caoba.
- Dorso: azul marino (por defecto), bordó, verde y negro.
- Se eligen con muestras visuales, se aplican al instante sin tocar la partida y quedan guardados.
- Todo tiene que leerse bien sobre todas las maderas.

### Interfaz

- Botones translúcidos y una tipografía moderna incluida en el proyecto.
- Sonidos de cartas y madera, animaciones fluidas y una celebración elegante al ganar.
- Tiene que andar fluido en el celular.
- Se puede **instalar** como app (en el celular y en la PC) y **jugar sin conexión**.
- Al pasar de "Spider retro" a "Eitlegs" no se pierden la partida ni las estadísticas ya guardadas.

## Pantalla

- Tiene que funcionar igual de bien en PC y en celular, desde 360 px de ancho.
- Las 10 columnas entran siempre, sin desplazamiento horizontal.
- En pantallas grandes las cartas crecen para aprovechar el ancho y el alto, sin que una columna larga se salga. La barra de arriba y la franja de abajo se alinean con las columnas.
- Si una columna es larga, las cartas se superponen más para que entre en la pantalla.
- En celular las cartas muestran solo valor y palo, grandes y legibles.
- Siempre visibles: movimientos, repartos restantes, escaleras completas, deshacer, nueva partida y pausa. El puntaje y el tiempo también, salvo que los oculte en Opciones.
- El botón de sonido no se mueve cuando el mazo se achica.
- Todos los textos en español rioplatense.

## Otras funciones

- **Deshacer:** ilimitado hasta el inicio, incluidos repartos y escaleras retiradas.
- **Guardado automático:** después de cada acción. Al volver a abrir, la partida sigue donde estaba, con su tiempo y su historial de deshacer. Si los datos guardados están dañados, empezar de cero sin romperse.
- **Tiempo:** se pausa cuando la pestaña no está visible y con cualquier ventana abierta. En una partida retomada sigue recién con mi primera acción.
- **Estadísticas y récords, solo míos y por dificultad:** partidas jugadas, ganadas, porcentaje, racha actual y mejor racha, mejor puntaje, mejor tiempo y menos movimientos. Una partida cuenta como jugada desde el primer movimiento; si la abandono después, es derrota. Botón para borrar todo, con confirmación.
- **Sonidos:** de cartas y madera, generados con Web Audio, sin archivos: levantar, apoyar, movimiento inválido, repartir, escalera completa y victoria. Botón de silencio que queda guardado.
- **Animaciones:** repartir, dar vuelta, levantar, retirar una escalera y una celebración elegante al ganar. Fluidas y cortas, sin bloquear el juego, y reducidas si el sistema pide menos movimiento. Al repartir, ninguna carta se ve boca arriba antes de salir del mazo.
- **Instalable y sin conexión:** se puede instalar como app (manifiesto e íconos propios) y, después de la primera visita, el juego completo (cartas, maderas, tipografía) anda sin internet, con un service worker hecho a mano, sin dependencias.

## Pantallas y menús

- **Pantalla de inicio:** Continuar (con dificultad, tiempo y puntaje de la partida guardada), Nueva partida, Estadísticas, Personalizar, Opciones y Cómo jugar.
- **Pausa,** con un botón y con Esc: Seguir, Reiniciar este mismo reparto, Nueva partida, Opciones, Cómo jugar e Ir al inicio. Esc primero cancela la selección o cierra la ventana abierta.
- **Confirmación** antes de reiniciar o abandonar una partida empezada (cuenta como perdida).
- **Opciones,** guardadas: volumen, silencio, velocidad de animaciones (normal, rápida o sin), mostrar u ocultar tiempo y puntaje, mazo a la izquierda o a la derecha, y baraja de 4 colores (diamantes azules y tréboles verdes).
- **Cómo jugar:** corto y visual, con ejemplos hechos con las cartas del juego, y la lista de atajos.
- **Sin salida:** si no queda ningún movimiento ni reparto, un aviso con Deshacer, Reiniciar o Nueva partida. Sin sugerir jugadas.
- **Atajos de teclado:** Ctrl+Z deshacer, D repartir, N nueva partida, M silencio, F pantalla completa y Esc.

## Organización del código

- `src/game/`: reglas en funciones puras, sin React ni acceso al navegador.
- `src/hooks/`: estado de la partida (con `useReducer`), arrastre, sonido y guardado.
- `src/components/`: componentes visuales.
- `src/offline/`: el service worker para instalarlo y jugar sin conexión.
- `src/styles/`: el CSS del estilo Moderno, sus maderas y dorsos, y la tipografía.
- `src/cards/`: las caras y los palos de las cartas, generados desde el mazo de RevK.
- `assets-src/`: los archivos originales de terceros (mazo de RevK), con su origen y licencia.
- `scripts/`: herramientas que preparan esos archivos (por ejemplo, la que optimiza las cartas).

## Forma de trabajo

Trabajá por etapas. Al terminar cada una, decime cómo probarla y esperá mi confirmación antes de seguir.

1. Reglas del juego y sus pruebas.
2. Tablero jugable con arrastre, tocar y tocar, y deshacer, con un estilo básico.
3. Los 4 estilos y el selector (reemplazados después por el estilo Moderno).
4. Guardado, estadísticas y récords.
5. Sonidos y animaciones.
6. Estilo Moderno, en este orden:
   1. Mostrar la mesa en ébano con un K, una Q, una J, un as y algunas numeradas, y esperar confirmación.
   2. Completar el estilo y la personalización, y que se pueda instalar y jugar sin conexión.
   3. Eliminar los 4 estilos viejos, su selector, tipografías, sonidos, animaciones y pruebas que ya no se usen.
6A. Nivel profesional, antes de la 7:
   - Arreglos: el tiempo se pausa con cualquier ventana abierta y, en una partida retomada, sigue recién con la primera acción; con menos de 10 cartas en la mesa se puede repartir aunque haya columnas vacías; al repartir, ninguna carta se ve boca arriba antes de salir del mazo; el botón de sonido no se mueve cuando se achica el mazo.
   - Nuevo: pantalla de inicio, menú de pausa (botón y Esc), confirmación al reiniciar o abandonar, Opciones guardadas, Cómo jugar, aviso de partida sin salida y atajos de teclado (ver "Pantallas y menús").
   - Pruebas para las reglas nuevas. Sin pistas ni movimientos automáticos.
7. Ajustes para celular, revisión final y un README para el portfolio.

Las pruebas de la etapa 1 tienen que cubrir: reparto inicial y cantidad de cartas por dificultad, movimientos válidos e inválidos, bloqueo del reparto con columnas vacías, retiro de escaleras, victoria y deshacer. Las de la 6A suman: repartir con menos de 10 cartas, partida sin salida, reiniciar el mismo reparto (y cómo cuenta en estadísticas y en el guardado), cuándo corre el reloj, opciones guardadas, atajos y qué hace Esc.

Las etapas 1 a 6 están terminadas y confirmadas. La 6A está terminada y espera confirmación; después sigue la 7.
