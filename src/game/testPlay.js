// Juega partidas al azar (con semilla) para las pruebas de guardado.

import { createRng } from './cards.js'
import { canDeal, canMove, canUndo, deal, moveCards, newGame, undo } from './game.js'

function legalMoves(state) {
  const moves = []
  state.columns.forEach((column, from) => {
    column.forEach((_, index) => {
      for (let to = 0; to < state.columns.length; to++) {
        if (canMove(state, from, index, to)) moves.push([from, index, to])
      }
    })
  })
  return moves
}

/** Hace `steps` acciones al azar: casi siempre mover, a veces repartir o deshacer. */
export function playRandom({ difficulty = 'easy', seed = 1, steps = 200 } = {}) {
  const rng = createRng(seed * 7 + 3)
  let state = newGame(difficulty, seed)
  for (let i = 0; i < steps; i++) {
    const roll = rng()
    const moves = legalMoves(state)
    if (roll < 0.1 && canUndo(state)) state = undo(state)
    else if ((roll < 0.2 || moves.length === 0) && canDeal(state).ok) state = deal(state)
    else if (moves.length > 0) state = moveCards(state, ...moves[Math.floor(rng() * moves.length)])
  }
  return state
}
