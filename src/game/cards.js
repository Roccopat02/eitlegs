// Cartas, mazos y mezcla. Funciones puras: no usan React ni el navegador.

export const SUITS = ['spades', 'hearts', 'diamonds', 'clubs']
export const RED_SUITS = ['hearts', 'diamonds']

export const ACE = 1
export const KING = 13

// Palos que entran en juego según la dificultad.
// Siempre son 104 cartas: 8 escaleras completas repartidas entre los palos.
export const DIFFICULTIES = {
  easy: ['spades'],
  medium: ['spades', 'hearts'],
  hard: SUITS,
}

export const TOTAL_CARDS = 104
export const TOTAL_RUNS = 8

export function isRed(suit) {
  return RED_SUITS.includes(suit)
}

/** Crea las 104 cartas, ordenadas y boca abajo. */
export function createDeck(difficulty) {
  const suits = DIFFICULTIES[difficulty]
  if (!suits) throw new Error(`Dificultad desconocida: ${difficulty}`)

  const copies = TOTAL_RUNS / suits.length
  const deck = []
  let id = 0
  for (const suit of suits) {
    for (let copy = 0; copy < copies; copy++) {
      for (let rank = ACE; rank <= KING; rank++) {
        deck.push({ id: id++, suit, rank, faceUp: false })
      }
    }
  }
  return deck
}

/**
 * Generador de números pseudoaleatorios con semilla (mulberry32).
 * Con la misma semilla siempre sale la misma mezcla: sirve para las pruebas
 * y para poder repetir una partida.
 */
export function createRng(seed) {
  let a = seed >>> 0
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Mezcla de Fisher-Yates. Devuelve un arreglo nuevo, no modifica el original. */
export function shuffle(items, rng) {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}
