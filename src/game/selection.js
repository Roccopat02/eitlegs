// Lógica de "tocar y tocar", como función pura: dado el estado, la selección
// actual y lo que se tocó, decide qué hacer. La interfaz solo ejecuta la respuesta.

import { canMove, isWon } from './game.js'
import { canPickUp } from './rules.js'

/**
 * selection: { col, index } | null
 * target:    { col, index } si se tocó una carta,
 *            { col, index: null } si se tocó el espacio libre de una columna,
 *            null si se tocó el fondo del tablero.
 *
 * Devuelve una de estas respuestas:
 *   { type: 'none' }                      no pasa nada
 *   { type: 'select', col, index }        seleccionar ese grupo
 *   { type: 'clear' }                     cancelar la selección
 *   { type: 'move', from, index, to }     hacer el movimiento
 *   { type: 'invalid', col, index }       temblor sobre esas cartas (la selección no cambia)
 */
export function resolveTap(state, selection, target) {
  if (isWon(state)) return selection ? { type: 'clear' } : { type: 'none' }

  const tappedCard = target && target.index !== null
  const pickable = tappedCard && canPickUp(state.columns[target.col], target.index)

  if (!selection) {
    if (pickable) return { type: 'select', col: target.col, index: target.index }
    if (tappedCard) return { type: 'invalid', col: target.col, index: target.index }
    return { type: 'none' }
  }

  // Fondo, la misma carta o el espacio libre de la propia columna: cancelar.
  if (!target) return { type: 'clear' }
  if (target.col === selection.col && (target.index === selection.index || !tappedCard)) {
    return { type: 'clear' }
  }

  if (canMove(state, selection.col, selection.index, target.col)) {
    return { type: 'move', from: selection.col, index: selection.index, to: target.col }
  }

  if (pickable) return { type: 'select', col: target.col, index: target.index }

  return { type: 'invalid', col: selection.col, index: selection.index }
}
