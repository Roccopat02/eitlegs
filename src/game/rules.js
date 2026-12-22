// Reglas sobre columnas sueltas. Una columna es un arreglo de cartas:
// el índice 0 es la carta de más abajo y la última es la que está a la vista.

import { ACE, KING } from './cards.js'

export const RUN_LENGTH = KING - ACE + 1

/** La carta de arriba de una columna, o null si está vacía. */
export function topCard(column) {
  return column.length > 0 ? column[column.length - 1] : null
}

/**
 * ¿Se puede levantar el grupo que empieza en `index`?
 * Tiene que estar boca arriba y ser una escalera descendente del mismo palo
 * que llega hasta el final de la columna.
 */
export function canPickUp(column, index) {
  if (!Number.isInteger(index) || index < 0 || index >= column.length) return false
  if (!column[index].faceUp) return false
  for (let i = index + 1; i < column.length; i++) {
    const below = column[i - 1]
    const card = column[i]
    if (!card.faceUp || card.suit !== below.suit || card.rank !== below.rank - 1) {
      return false
    }
  }
  return true
}

/**
 * ¿Se puede apoyar un grupo (ya validado con canPickUp) sobre esta columna?
 * En una vacía entra cualquiera; si no, la carta de arriba tiene que valer
 * exactamente uno más que la primera del grupo, sin importar el palo.
 * Sobre un as no va nada, porque no hay carta que valga cero.
 */
export function canDrop(group, column) {
  if (group.length === 0) return false
  const target = topCard(column)
  if (!target) return true
  return target.faceUp && target.rank === group[0].rank + 1
}

/** Si la carta de arriba está boca abajo, la da vuelta. Devuelve una columna nueva. */
export function flipTop(column) {
  const top = topCard(column)
  if (!top || top.faceUp) return column
  return [...column.slice(0, -1), { ...top, faceUp: true }]
}

/**
 * Si las últimas 13 cartas forman una escalera de rey a as del mismo palo,
 * devuelve su palo. Si no, null.
 */
export function completedRunSuit(column) {
  if (column.length < RUN_LENGTH) return null
  const start = column.length - RUN_LENGTH
  const first = column[start]
  if (first.rank !== KING) return null
  return canPickUp(column, start) ? first.suit : null
}

/**
 * Retira todas las escaleras completas que haya al final de la columna
 * y da vuelta la carta que quede descubierta.
 * Devuelve { column, removed } donde removed es la lista de palos retirados.
 */
export function removeCompletedRuns(column) {
  let current = column
  const removed = []
  let suit = completedRunSuit(current)
  while (suit) {
    removed.push(suit)
    current = flipTop(current.slice(0, -RUN_LENGTH))
    suit = completedRunSuit(current)
  }
  return { column: current, removed }
}
