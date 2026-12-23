// Qué cambió entre dos estados de la partida, para saber qué animar y qué
// sonar. Funciones puras, sin React ni navegador.
//
// Las animaciones y los sonidos salen de comparar el estado anterior con el
// nuevo, no de las acciones: así no importa si el movimiento vino de un
// arrastre, de tocar y tocar o del teclado, y Deshacer no necesita un caso aparte.

import { DEAL_SIZE, isWon } from '../game/game.js'
import { KING } from '../game/cards.js'

const NONE = Object.freeze({ type: 'none', dealt: [], flipped: [], leaving: [], won: false })

/**
 * Devuelve { type, dealt, flipped, leaving, won }:
 * - type: 'none' | 'new' | 'move' | 'deal' | 'undo'
 * - dealt: ids de las cartas que llegan desde el mazo, en orden de reparto.
 * - flipped: ids de las cartas que se dieron vuelta solas.
 * - leaving: escaleras retiradas, [{ col, cards, slot }]: la columna de donde
 *   salen, sus 13 cartas de rey a as y el lugar que ocupan en la franja inferior.
 * - won: true si con este cambio se ganó la partida.
 */
export function describeTransition(prev, next) {
  if (!next || prev === next) return NONE

  // Partida nueva, reiniciada o la primera: se reparten todas las cartas de la mesa.
  if (!prev || prev.seed !== next.seed || prev.difficulty !== next.difficulty || (prev.attempt ?? 0) !== (next.attempt ?? 0)) {
    if (next.history.length > 0 || next.moves > 0 || next.undos > 0) return NONE
    return { ...NONE, type: 'new', dealt: initialDealOrder(next.columns) }
  }

  // Deshacer vuelve la mesa a una foto anterior: sin animaciones.
  if (next.undos > prev.undos) return { ...NONE, type: 'undo' }

  const isDeal = next.stock.length < prev.stock.length
  const isMove = next.moves > prev.moves
  if (!isDeal && !isMove) return NONE

  const dealtCards = isDeal ? prev.stock.slice(-DEAL_SIZE) : []
  return {
    type: isDeal ? 'deal' : 'move',
    dealt: dealtCards.map((card) => card.id).filter((id) => onTable(next, id)),
    flipped: flippedIds(prev, next),
    leaving: leavingRuns(prev, next, dealtCards),
    won: isWon(next) && !isWon(prev),
  }
}

/** Orden en que se reparten las cartas al empezar: fila por fila, de izquierda a derecha. */
function initialDealOrder(columns) {
  const order = []
  const rows = Math.max(...columns.map((column) => column.length))
  for (let row = 0; row < rows; row++) {
    for (const column of columns) if (row < column.length) order.push(column[row].id)
  }
  return order
}

function onTable(state, id) {
  return state.columns.some((column) => column.some((card) => card.id === id))
}

/** Cartas que estaban boca abajo en la mesa y ahora están boca arriba. */
function flippedIds(prev, next) {
  const wasDown = new Set()
  for (const column of prev.columns) for (const card of column) if (!card.faceUp) wasDown.add(card.id)
  const flipped = []
  for (const column of next.columns) {
    for (const card of column) if (card.faceUp && wasDown.has(card.id)) flipped.push(card.id)
  }
  return flipped
}

/**
 * Escaleras retiradas: las cartas que estaban en juego antes y ya no están en
 * la mesa. Cada escalera sale de la columna donde estaba su rey (un rey nunca
 * se mueve encima de otra carta, así que ahí se completó).
 */
function leavingRuns(prev, next, dealtCards) {
  const added = next.completed.length - prev.completed.length
  if (added <= 0) return []

  const stillThere = new Set(next.columns.flat().map((card) => card.id))
  // Columna de cada carta antes del cambio; las repartidas, en la que les tocó.
  const removed = []
  prev.columns.forEach((column, col) => {
    for (const card of column) if (!stillThere.has(card.id)) removed.push({ card, col })
  })
  dealtCards.forEach((card, col) => {
    if (!stillThere.has(card.id)) removed.push({ card, col })
  })

  const kings = removed.filter((item) => item.card.rank === KING)
  return kings.map((king, i) => {
    // Con una sola escalera, todo lo retirado es suyo (las cartas movidas
    // venían de otra columna). Con varias (en un reparto), cada una tiene lo de su columna.
    const own = kings.length === 1 ? removed : removed.filter((item) => item.col === king.col)
    const cards = own
      .map((item) => ({ ...item.card, faceUp: true }))
      .filter((card) => card.suit === king.card.suit)
      .sort((a, b) => b.rank - a.rank)
    return { col: king.col, cards, slot: prev.completed.length + i }
  })
}
