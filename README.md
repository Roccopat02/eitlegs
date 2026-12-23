# Eitlegs

**Solitario Spider con naipes clásicos sobre una mesa de madera.** Se juega en
el navegador, se instala como app en el celular o en la PC y anda sin conexión.

**Jugar:** https://roccopat02.github.io/eitlegs/

> 📸 **CAPTURA: partida en la PC** (1440 × 900, partida empezada, mesa de
> ébano). Guardala como `docs/capturas/pc.png` y descomentá la línea de abajo.

<!-- ![Partida de Eitlegs en la PC](docs/capturas/pc.png) -->

El nombre suena a *eight legs*, "ocho patas", como la araña que le da nombre al
Spider. El logo es una pica con ocho patas doradas.

## Funciones

- **Las reglas del Spider de siempre:** 104 cartas, 10 columnas, 5 repartos y
  8 escaleras de rey a as. Tres dificultades: fácil (1 palo), media (2) y
  difícil (4).
- **Dos formas de mover:** arrastrar y soltar, con mouse o con el dedo, o
  tocar una carta y después la columna de destino.
- **El juego nunca juega por vos:** no hay pistas, ni jugadas automáticas, ni
  autocompletar. Lo único automático es dar vuelta cartas y retirar escaleras
  completas.
- **Deshacer sin límite,** hasta el comienzo, incluidos los repartos y las
  escaleras retiradas.
- **Guardado automático:** al volver a abrir, la partida sigue donde estaba,
  con su tiempo y todo su historial de deshacer.
- **Estadísticas por dificultad:** partidas jugadas y ganadas, rachas, mejor
  puntaje, mejor tiempo y menos movimientos. La pantalla de victoria compara
  cada partida con tus récords.
- **Personalización:** cuatro maderas (ébano, nogal, roble y caoba) y cuatro
  dorsos, que se aplican al instante sin tocar la partida.
- **Opciones:** volumen, velocidad de las animaciones, mostrar u ocultar el
  tiempo y el puntaje, mazo a la izquierda o a la derecha y baraja de 4 colores.
- **Sonidos de cartas y madera** generados en el momento con Web Audio, sin
  archivos de audio.
- **Celular y PC:** las 10 columnas entran siempre, desde 360 px de ancho. En
  el celular vertical, Deshacer y Pausa quedan al alcance del pulgar; acostado,
  todo va en una sola barra angosta.
- **Instalable y sin conexión:** después de la primera visita el juego
  completo (cartas, maderas y tipografía) anda sin internet. Cuando hay una
  versión nueva aparece un aviso discreto para actualizar, sin cortar la
  partida.
- **Teclado:** se puede jugar entero con el teclado. Atajos: Ctrl+Z deshacer,
  D repartir, N nueva partida, M silencio, F pantalla completa y Esc.

> 📸 **CAPTURAS: celular** (390 × 844 vertical, y 844 × 390 acostado).
> Guardalas como `docs/capturas/celular.png` y `docs/capturas/celular-acostado.png`.

<!--
<p>
  <img src="docs/capturas/celular.png" alt="Eitlegs en un celular vertical" width="280">
  <img src="docs/capturas/celular-acostado.png" alt="Eitlegs en un celular acostado" width="560">
</p>
-->

> 📸 **CAPTURAS: pantallas** (inicio, pausa, victoria con "¡Nuevo récord!" y
> estadísticas). Guardalas en `docs/capturas/` con esos nombres.

<!--
| Inicio | Victoria | Estadísticas |
|---|---|---|
| ![Inicio](docs/capturas/inicio.png) | ![Victoria](docs/capturas/victoria.png) | ![Estadísticas](docs/capturas/estadisticas.png) |
-->

## Decisiones técnicas

**Pocas dependencias.** React y Vite, en JavaScript y con CSS puro con
variables. No hay librerías de componentes, de estado, de arrastre, de
animación ni de PWA: todo eso está hecho para este juego.

**Las reglas son funciones puras** (`src/game/`), sin React ni navegador.
Reciben una partida y devuelven otra nueva, sin modificar la anterior. Eso hace
que se puedan probar solas y que React las use directo como reductor
(`useReducer`). Las partidas salen de una semilla, así que "Reiniciar este
mismo reparto" vuelve a armar exactamente las mismas cartas.

**Arrastre propio con Pointer Events,** el mismo código para mouse, dedo y
lápiz. La API de drag and drop de HTML5 no anda bien en celulares. Un toque y un
arrastre se distinguen por un umbral de 6 px. Mientras se arrastra, la posición
se escribe directo en el estilo del grupo, sin pasar por React, para no volver
a dibujar el tablero con cada pixel.

**El tamaño de las cartas se calcula** (`src/components/layout.js`, también
funciones puras y probadas): crecen en pantallas grandes, y en las columnas
largas se superponen más para que nunca se salgan de la pantalla. En el
celular las cartas muestran solo el valor y el palo, grandes.

**Animaciones que no frenan el juego.** Primero cambia la partida y después se
anima el dibujo (Web Animations API). Se puede seguir jugando mientras corren;
si llega otro cambio, terminan en el acto. Las ventanas cambian con View
Transitions. Todo se reduce si el sistema pide menos movimiento.

**Guardado compacto y a prueba de errores.** Cada carta se guarda en un solo
carácter, y el historial de deshacer guarda solo las diferencias entre jugadas
(unos 10 caracteres por jugada). Al leer se verifica todo: si los datos están
dañados, el juego empieza de cero sin romperse. Si `localStorage` se llena, se
guarda la partida con el historial más reciente que entre.

**Service worker hecho a mano** (`src/offline/`). Al compilar, un plugin de
Vite le pasa la lista de todos los archivos que salieron y una versión que
cambia con ellos. Una versión nueva se baja en segundo plano y queda esperando:
el juego avisa y se actualiza recién cuando el jugador toca "Actualizar" (la
partida ya está guardada) o la próxima vez que lo abre.

**Sonidos sintetizados.** Cada sonido es una receta de notas cortas (ruido
filtrado para las cartas, un golpe grave para la madera) que se toca con Web
Audio. No hay archivos de audio.

**Accesibilidad.** Se juega con teclado. Las ventanas toman el foco y dejan
inerte lo que tienen atrás. Los palos se distinguen siempre por la forma, no
solo por el color, y hay una baraja de 4 colores. Los botones tienen nombre
para lectores de pantalla y lugar suficiente para el dedo.

**Seguridad.** No hay servidor, cuentas ni datos que salgan del navegador: todo
queda en `localStorage`. El juego no pide nada a otros sitios y nunca arma HTML
con texto. La versión publicada trae una política de seguridad de contenido
(CSP) que solo deja cargar archivos del propio sitio.

**Liviano.** La primera visita baja unos 265 KB (con compresión). Después, el
service worker guarda el resto en segundo plano (1,5 MB en total, con las
cuatro maderas y las 78 caras de cartas). Con el procesador de un celular de
gama media simulado (4 veces más lento) y 4G lenta, la pantalla aparece en
alrededor de un segundo y medio, y repartir, arrastrar y abrir ventanas no
pierden cuadros.

### Organización

| Carpeta | Qué hay |
|---|---|
| `src/game/` | Reglas, puntaje, estadísticas y guardado, en funciones puras |
| `src/hooks/` | Estado de la partida, reloj, arrastre, animaciones, sonido y guardado |
| `src/components/` | Componentes visuales y sus cálculos (tamaño de las cartas, atajos) |
| `src/offline/` | El service worker y el aviso de versión nueva |
| `src/styles/` | El estilo, las maderas, los dorsos y la tipografía |
| `src/cards/` | Caras y palos de las cartas, generados desde el mazo de RevK |
| `assets-src/` | Los archivos originales de terceros, con su origen y licencia |
| `scripts/` | La herramienta que optimiza las cartas |

## Cómo correrlo

Hace falta [Node.js](https://nodejs.org) 20.19 o más nuevo (o 22.12 o más nuevo).

```bash
npm install
npm run dev        # servidor de desarrollo, en http://localhost:5173
```

Otros comandos:

```bash
npm test           # pruebas (Vitest), quedan mirando cambios; --run para una sola pasada
npm run lint       # revisión del código (ESLint)
npm run build      # compila en dist/, listo para publicar en /eitlegs/
npm run preview    # sirve lo compilado en http://localhost:4173/eitlegs/
```

El service worker solo se usa en la versión compilada: para probar el modo sin
conexión o el aviso de versión nueva, usá `npm run build` y `npm run preview`.

Para publicarlo en otra carpeta: `BASE_PATH=/ npm run build`. La dirección
completa para la vista previa de los links está en `.env` (`VITE_SITE_URL`).

Las caras de las cartas ya vienen generadas en `src/cards/`. Para volver a
generarlas desde el mazo original: `node scripts/optimize-cards.mjs`.

### Publicación

Cada `push` a `main` corre el lint, las pruebas y la compilación en GitHub
Actions (`.github/workflows/deploy.yml`) y, si todo pasa, publica en GitHub
Pages.

## Pruebas

259 pruebas con Vitest sobre todo lo que se puede probar sin navegador:

- **Reglas:** reparto inicial y cartas por dificultad, movimientos válidos e
  inválidos, grupos que se pueden mover, reparto bloqueado con columnas vacías
  (y la excepción con menos de 10 cartas en la mesa), retiro de escaleras,
  victoria, partida sin salida, deshacer y reiniciar el mismo reparto.
- **Puntaje y estadísticas:** cuándo una partida cuenta como jugada, rachas,
  récords, abandonar y reiniciar.
- **Guardado:** ida y vuelta del formato compacto, datos dañados o de otra
  versión, `localStorage` lleno o ausente, y el paso de las claves viejas de
  cuando el juego se llamaba "Spider retro".
- **Interfaz sin navegador:** tamaño de las cartas en columnas de 5 a 25 cartas
  en pantallas de 360 × 640 y 390 × 844, selección con toques, atajos, qué hace
  Esc, cuándo corre el reloj, opciones y sonidos.
- **Versión nueva:** cuándo se avisa y qué pasa al actualizar, con un service
  worker de mentira.

Además se probó en Edge con Chrome DevTools Protocol: instalación, modo sin
conexión y actualización bajo `/eitlegs/`, tamaños de pantalla, foco y
rendimiento.

## Créditos y licencias

**Código:** licencia [MIT](LICENSE), © 2026 Rocco Patricelli. Cubre el código
fuente del juego (todo lo que está en `src/`, `scripts/` y la configuración).

**Recursos de terceros:** las cartas, las maderas y la tipografía no son parte
de la licencia MIT. Cada uno tiene la suya, anotada junto a sus archivos:

- **Cartas:** mazo SVG de Adrian Kennard (RevK), https://www.me.uk/cards/,
  licencia [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)
  (dominio público). Las figuras se pasaron a rojo, amarillo y negro y se
  optimizaron. Detalle en `assets-src/revk-cards/ORIGEN.md`.
- **Maderas:** texturas de [Poly Haven](https://polyhaven.com), licencia
  [CC0 1.0](https://polyhaven.com/license). Detalle en
  `src/assets/wood/ORIGEN.md`.
- **Tipografía:** [Manrope](https://github.com/googlefonts/manrope), de The
  Manrope Project Authors, licencia SIL Open Font License 1.1
  (`src/assets/fonts/OFL-manrope.txt`).
- **Logo, íconos, dorsos y sonidos:** hechos para este proyecto, bajo la misma
  licencia MIT que el código.
- **React y Vite:** licencia MIT.
