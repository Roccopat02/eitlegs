// Ayudas para armar mesas a mano en las pruebas.

let nextId = 1000

/** Carta boca arriba. Ej.: c(13, 'spades'). Para boca abajo: c(5, 'hearts', false). */
export function c(rank, suit = 'spades', faceUp = true) {
  return { id: nextId++, suit, rank, faceUp }
}

/** Escalera descendente del mismo palo, de `from` a `to` (ambos incluidos). */
export function run(from, to, suit = 'spades') {
  const cards = []
  for (let rank = from; rank >= to; rank--) cards.push(c(rank, suit))
  return cards
}

/** Estado de partida con las columnas indicadas; las que falten quedan vacías. */
export function makeState({ columns = [], stock = [], completed = [], ...rest } = {}) {
  const all = Array.from({ length: 10 }, (_, i) => columns[i] ?? [])
  return {
    difficulty: 'easy',
    seed: 1,
    columns: all,
    stock,
    completed,
    moves: 0,
    undos: 0,
    history: [],
    ...rest,
  }
}

/** n cartas boca abajo para el mazo. */
export function stockOf(n, suit = 'spades') {
  return Array.from({ length: n }, (_, i) => c((i % 13) + 1, suit, false))
}
