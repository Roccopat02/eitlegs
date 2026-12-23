// Cuándo corre el reloj de la partida. Función pura, para poder probarla.

import { hasStarted, isStuck, isWon } from '../game/game.js'

/**
 * El reloj corre solo si:
 * - hay una partida empezada, sin ganar y con algo para jugar (sin
 *   movimientos ni repartos no hay nada que cronometrar),
 * - ya se jugó en esta visita (active): una partida retomada sigue recién con
 *   la primera acción, no apenas se abre la página,
 * - no hay ninguna ventana abierta (paused) y la pestaña está a la vista (eso
 *   lo resuelve useGameClock).
 */
export function clockRunning(game, { active, paused }) {
  return Boolean(game && active && !paused && hasStarted(game) && !isWon(game) && !isStuck(game))
}
