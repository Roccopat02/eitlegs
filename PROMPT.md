# Solitario Spider retro: prompt del proyecto

Quiero que construyas conmigo una webapp de solitario Spider con estética retro. Es un proyecto personal para mi portfolio. Sé HTML, CSS y JavaScript, pero es mi primera vez con React, así que explicame brevemente los conceptos nuevos cuando aparezcan.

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
- No se puede repartir si hay alguna columna vacía. En ese caso, mostrar un aviso.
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

## Los 4 estilos

Un selector permite cambiar de estilo en cualquier momento **sin perder ni reiniciar la partida**. El elegido queda guardado. Por defecto: pixel art.

1. **Escritorio años 90:** ventana gris con bordes biselados, barra de título azul, menú clásico, paño verde, cartas blancas y tipografía de sistema.
2. **Pixel art 8/16 bits:** paleta limitada en violetas, naranjas y crema, cartas y palos dibujados con píxeles, bordes gruesos sin suavizar y tipografía "Press Start 2P".
3. **Terminal CRT:** fósforo verde sobre negro, líneas de barrido, brillo leve, tipografía "VT323" y textos como comandos.
4. **Arcade años 80:** fondo oscuro con grilla, cian, magenta y amarillo neón, y el récord siempre visible.

Condiciones:

- Cada estilo cambia todo: cartas, dorso, tablero, botones, ventanas y tipografía. No alcanza con cambiar colores.
- La lógica y los componentes son los mismos para los cuatro. El estilo se aplica con `data-theme` y variables CSS, un archivo CSS por estilo.
- Los cuatro palos se distinguen siempre por su forma, no solo por el color. En la terminal, además, diferenciá los rojos invirtiendo los colores de la carta.
- Diseños originales: no copies cartas, íconos, logos ni nombres de juegos existentes.

## Pantalla

- Tiene que funcionar igual de bien en PC y en celular, desde 360 px de ancho.
- Las 10 columnas entran siempre, sin desplazamiento horizontal.
- Si una columna es larga, las cartas se superponen más para que entre en la pantalla.
- En celular las cartas muestran solo valor y palo, grandes y legibles.
- Siempre visibles: puntaje, movimientos, tiempo, repartos restantes, escaleras completas, deshacer y nueva partida.
- Todos los textos en español rioplatense.

## Otras funciones

- **Deshacer:** ilimitado hasta el inicio, incluidos repartos y escaleras retiradas.
- **Guardado automático:** después de cada acción. Al volver a abrir, la partida sigue donde estaba, con su tiempo y su historial de deshacer. Si los datos guardados están dañados, empezar de cero sin romperse.
- **Tiempo:** se pausa cuando la pestaña no está visible.
- **Estadísticas y récords, solo míos y por dificultad:** partidas jugadas, ganadas, porcentaje, racha actual y mejor racha, mejor puntaje, mejor tiempo y menos movimientos. Una partida cuenta como jugada desde el primer movimiento; si la abandono después, es derrota. Botón para borrar todo, con confirmación.
- **Sonidos:** generados con Web Audio, sin archivos, distintos por estilo: levantar, apoyar, movimiento inválido, repartir, escalera completa y victoria. Botón de silencio que queda guardado.
- **Animaciones:** repartir, dar vuelta, retirar una escalera y una celebración propia de cada estilo al ganar. Cortas, sin bloquear el juego, y reducidas si el sistema pide menos movimiento.

## Organización del código

- `src/game/`: reglas en funciones puras, sin React ni acceso al navegador.
- `src/hooks/`: estado de la partida (con `useReducer`), arrastre, sonido y guardado.
- `src/components/`: componentes visuales.
- `src/themes/`: un CSS por estilo.

## Forma de trabajo

Trabajá por etapas. Al terminar cada una, decime cómo probarla y esperá mi confirmación antes de seguir.

1. Reglas del juego y sus pruebas.
2. Tablero jugable con arrastre, tocar y tocar, y deshacer, con un estilo básico.
3. Los 4 estilos y el selector.
4. Guardado, estadísticas y récords.
5. Sonidos y animaciones.
6. Ajustes para celular, revisión final y un README para el portfolio.

Las pruebas de la etapa 1 tienen que cubrir: reparto inicial y cantidad de cartas por dificultad, movimientos válidos e inválidos, bloqueo del reparto con columnas vacías, retiro de escaleras, victoria y deshacer.

Empezá por la etapa 1.
