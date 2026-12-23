// Partida guardada en formato compacto, y su lectura con verificación.
// Funciones puras: convierten la partida en un objeto simple listo para
// JSON.stringify y al revés. No tocan localStorage (eso está en src/hooks/storage.js).
//
// Cómo se achica:
// - Cada carta es UN carácter. El palo y el valor no se guardan: salen de
//   createDeck(dificultad), que siempre arma las cartas en el mismo orden, así
//   que alcanza con el id y si está boca arriba (código = id * 2 + boca arriba).
//   Ese número se corre a una zona de Unicode (letras latinas con tilde, desde
//   U+0100) que JSON no necesita escapar.
// - El historial no guarda fotos enteras de la mesa sino diferencias: cada foto
//   se describe a partir de la siguiente (la más nueva), y solo se anotan las
//   columnas que cambiaron. Por cada una: cuántas cartas del principio son
//   iguales y qué cartas siguen. Una jugada típica ocupa unos 10 caracteres.

import { DIFFICULTIES, TOTAL_CARDS, TOTAL_RUNS, createDeck } from './cards.js'
import { COLUMN_COUNT, DEAL_SIZE } from './game.js'
import { RUN_LENGTH } from './rules.js'

export const SAVE_VERSION = 1

const CODE_BASE = 0x100
const SUIT_CODES = { spades: 's', hearts: 'h', diamonds: 'd', clubs: 'c' }
const SUIT_BY_CODE = { s: 'spades', h: 'hearts', d: 'diamonds', c: 'clubs' }

// Lugares de la mesa en una diferencia: '0' a '9' son columnas, 's' el mazo
// y 'x' las escaleras retiradas.
const STOCK_SLOT = 's'
const COMPLETED_SLOT = 'x'

// ---------- Cartas y listas ----------

function cardCode(card) {
  return String.fromCharCode(CODE_BASE + card.id * 2 + (card.faceUp ? 1 : 0))
}

function encodeCards(cards) {
  let text = ''
  for (const card of cards) text += cardCode(card)
  return text
}

function encodeSuits(suits) {
  return suits.map((suit) => SUIT_CODES[suit]).join('')
}

/** Tabla código → carta para una dificultad. Las cartas son inmutables, así que se comparten. */
function cardTable(difficulty) {
  const table = new Map()
  for (const card of createDeck(difficulty)) {
    table.set(cardCode(card), card)
    const up = { ...card, faceUp: true }
    table.set(cardCode(up), up)
  }
  return table
}

function decodeCards(text, table) {
  if (typeof text !== 'string') throw new Error('Lista de cartas inválida')
  const cards = []
  for (const char of text) {
    const card = table.get(char)
    if (!card) throw new Error('Carta inválida')
    cards.push(card)
  }
  return cards
}

function decodeSuits(text, difficulty) {
  if (typeof text !== 'string') throw new Error('Escaleras inválidas')
  return [...text].map((char) => {
    const suit = SUIT_BY_CODE[char]
    if (!DIFFICULTIES[difficulty].includes(suit)) throw new Error('Palo inválido')
    return suit
  })
}

// ---------- Diferencias del historial ----------

function sameCard(a, b) {
  return a.id === b.id && a.faceUp === b.faceUp
}

function sameSuit(a, b) {
  return a === b
}

function commonPrefix(a, b, same) {
  const max = Math.min(a.length, b.length)
  let i = 0
  while (i < max && same(a[i], b[i])) i++
  return i
}

/** Describe la foto `older` a partir de la foto `newer`. */
function encodeDiff(older, newer) {
  const parts = []
  const add = (slot, a, b, same, encode) => {
    if (a === b) return
    const prefix = commonPrefix(a, b, same)
    if (prefix === a.length && prefix === b.length) return
    parts.push(`${slot}.${prefix}.${encode(a.slice(prefix))}`)
  }
  older.columns.forEach((column, i) => add(i, column, newer.columns[i], sameCard, encodeCards))
  add(STOCK_SLOT, older.stock, newer.stock, sameCard, encodeCards)
  add(COMPLETED_SLOT, older.completed, newer.completed, sameSuit, encodeSuits)
  return parts.join(';')
}

function applyDiff(text, newer, table, difficulty) {
  if (typeof text !== 'string') throw new Error('Historial inválido')
  const older = { columns: [...newer.columns], stock: newer.stock, completed: newer.completed }
  if (text === '') return older

  const restore = (base, prefixText, tail) => {
    const prefix = Number(prefixText)
    if (!Number.isInteger(prefix) || prefix < 0 || prefix > base.length) {
      throw new Error('Diferencia inválida')
    }
    return [...base.slice(0, prefix), ...tail]
  }

  for (const part of text.split(';')) {
    const pieces = part.split('.')
    if (pieces.length !== 3) throw new Error('Diferencia inválida')
    const [slot, prefix, tail] = pieces
    if (slot === STOCK_SLOT) {
      older.stock = restore(newer.stock, prefix, decodeCards(tail, table))
    } else if (slot === COMPLETED_SLOT) {
      older.completed = restore(newer.completed, prefix, decodeSuits(tail, difficulty))
    } else {
      const i = Number(slot)
      if (!/^\d$/.test(slot) || i >= COLUMN_COUNT) throw new Error('Columna inválida')
      older.columns[i] = restore(newer.columns[i], prefix, decodeCards(tail, table))
    }
  }
  return older
}

// Las diferencias ya calculadas se recuerdan: el guardado se hace después de
// cada acción y casi todo el historial es el mismo de la vez anterior.
// WeakMap no impide que se borren las fotos que ya no se usan.
const diffCache = new WeakMap()

function cachedDiff(older, newer) {
  const cached = diffCache.get(older)
  if (cached && cached.newer === newer) return cached.text
  const text = encodeDiff(older, newer)
  diffCache.set(older, { newer, text })
  return text
}

// ---------- Verificación ----------

/**
 * Revisa que una foto de la mesa sea posible: cada carta una sola vez, la
 * cantidad justa según las escaleras retiradas, el mazo boca abajo y en
 * múltiplos de 10, y ninguna carta boca abajo encima de una boca arriba.
 */
function checkBoard({ columns, stock, completed }) {
  if (completed.length > TOTAL_RUNS) throw new Error('Demasiadas escaleras')
  if (stock.length % DEAL_SIZE !== 0) throw new Error('Mazo incompleto')
  if (stock.some((card) => card.faceUp)) throw new Error('Mazo boca arriba')

  const seen = new Set()
  const cards = [...columns.flat(), ...stock]
  for (const card of cards) {
    if (seen.has(card.id)) throw new Error('Carta repetida')
    seen.add(card.id)
  }
  if (cards.length !== TOTAL_CARDS - RUN_LENGTH * completed.length) {
    throw new Error('Faltan o sobran cartas')
  }

  for (const column of columns) {
    let faceUpSeen = false
    for (const card of column) {
      if (card.faceUp) faceUpSeen = true
      else if (faceUpSeen) throw new Error('Carta boca abajo sobre una boca arriba')
    }
    if (column.length > 0 && !column[column.length - 1].faceUp) {
      throw new Error('Columna tapada')
    }
  }
}

function isCount(value) {
  return Number.isInteger(value) && value >= 0
}

// ---------- Entrada y salida ----------

/**
 * Convierte la sesión ({ game, elapsedMs }) en un objeto para guardar.
 * historyLimit permite guardar solo las últimas N fotos del historial (para
 * cuando no entra todo). Las más viejas son las que se descartan.
 */
export function serializeSession({ game, elapsedMs }, historyLimit = Infinity) {
  const keep = Math.max(0, Math.min(game.history.length, historyLimit))
  const history = []
  let newer = game
  for (let i = game.history.length - 1; i >= game.history.length - keep; i--) {
    history.push(cachedDiff(game.history[i], newer))
    newer = game.history[i]
  }
  history.reverse()

  return {
    v: SAVE_VERSION,
    difficulty: game.difficulty,
    seed: game.seed,
    moves: game.moves,
    undos: game.undos,
    attempt: game.attempt ?? 0,
    elapsedMs: Math.round(elapsedMs),
    columns: game.columns.map(encodeCards),
    stock: encodeCards(game.stock),
    completed: encodeSuits(game.completed),
    history,
  }
}

/**
 * Lee un objeto guardado. Si algo no cierra (versión, forma, cartas
 * imposibles), devuelve null en vez de tirar un error: la app arranca de cero.
 */
export function deserializeSession(data) {
  try {
    return readSession(data)
  } catch {
    return null
  }
}

function readSession(data) {
  if (!data || typeof data !== 'object' || data.v !== SAVE_VERSION) throw new Error('Versión')
  const { difficulty, seed, moves, undos, elapsedMs } = data
  if (!Object.hasOwn(DIFFICULTIES, difficulty)) throw new Error('Dificultad')
  if (!Number.isFinite(seed)) throw new Error('Semilla')
  if (!isCount(moves) || !isCount(undos)) throw new Error('Contadores')
  if (!Number.isFinite(elapsedMs) || elapsedMs < 0) throw new Error('Tiempo')
  // Los guardados de antes no tienen intento: es el primero.
  const attempt = data.attempt ?? 0
  if (!isCount(attempt)) throw new Error('Intento')
  if (!Array.isArray(data.columns) || data.columns.length !== COLUMN_COUNT) throw new Error('Columnas')
  if (!Array.isArray(data.history)) throw new Error('Historial')

  const table = cardTable(difficulty)
  const board = {
    columns: data.columns.map((text) => decodeCards(text, table)),
    stock: decodeCards(data.stock, table),
    completed: decodeSuits(data.completed, difficulty),
  }
  checkBoard(board)

  // El historial se arma de atrás para adelante: cada foto sale de la siguiente.
  const history = new Array(data.history.length)
  let newer = board
  for (let i = data.history.length - 1; i >= 0; i--) {
    const older = applyDiff(data.history[i], newer, table, difficulty)
    checkBoard(older)
    history[i] = older
    newer = older
  }

  const game = { difficulty, seed, ...board, moves, undos, history, attempt }
  return { game, elapsedMs }
}
