// Estado completo de una partida y las acciones que lo cambian.
// Todas las funciones son puras: reciben un estado y devuelven uno nuevo,
// sin modificar el anterior. Si la acción no es válida, devuelven el mismo
// estado (la misma referencia), así es fácil detectar que no pasó nada.
// Esto encaja directo con useReducer en la etapa 2.

import { TOTAL_RUNS, createDeck, createRng, shuffle } from './cards.js'
import { canDrop, canPickUp, flipTop, removeCompletedRuns } from './rules.js'

export const COLUMN_COUNT = 10
export const DEAL_SIZE = COLUMN_COUNT
export const INITIAL_SCORE = 500
export const RUN_BONUS = 100

// Las primeras 4 columnas reciben 6 cartas y las otras 6 reciben 5: 54 en total.
const INITIAL_COLUMN_SIZES = [6, 6, 6, 6, 5, 5, 5, 5, 5, 5]

/**
 * Forma del estado:
 * {
 *   difficulty: 'easy' | 'medium' | 'hard',
 *   seed: number,
 *   columns: Carta[][],   // 10 columnas
 *   stock: Carta[],       // mazo para repartir, boca abajo
 *   completed: string[],  // palos de las escaleras retiradas, en orden
 *   moves: number,        // movimientos de cartas hechos (no se descuentan al deshacer)
 *   undos: number,        // veces que se deshizo
 *   history: Foto[],      // fotos anteriores para deshacer
 *   attempt: number,      // cuántas veces se reinició este mismo reparto después de empezarlo
 * }
 * Una Foto es { columns, stock, completed }: lo que hay en la mesa.
 */

export function newGame(difficulty = 'easy', seed = Date.now(), attempt = 0) {
  const deck = shuffle(createDeck(difficulty), createRng(seed))

  let next = 0
  const columns = INITIAL_COLUMN_SIZES.map((size) => {
    const column = deck.slice(next, next + size)
    next += size
    return flipTop(column)
  })

  return {
    difficulty,
    seed,
    columns,
    stock: deck.slice(next),
    completed: [],
    moves: 0,
    undos: 0,
    history: [],
    attempt,
  }
}

/**
 * Vuelve a empezar el mismo reparto (misma dificultad y semilla). Si la
 * partida ya estaba empezada, es otro intento: para las estadísticas, la
 * anterior cuenta como perdida y esta como una partida nueva.
 */
export function restartGame(state) {
  const attempt = state.attempt ?? 0
  return newGame(state.difficulty, state.seed, hasStarted(state) ? attempt + 1 : attempt)
}

// ---------- Consultas ----------

/** Puntaje: 500, -1 por movimiento y por deshacer, +100 por escalera. Nunca menos de 0. */
export function getScore(state) {
  const score = INITIAL_SCORE - state.moves - state.undos + RUN_BONUS * state.completed.length
  return Math.max(0, score)
}

export function dealsLeft(state) {
  return Math.floor(state.stock.length / DEAL_SIZE)
}

export function isWon(state) {
  return state.completed.length === TOTAL_RUNS
}

/** La partida cuenta como jugada desde la primera acción (para las estadísticas). */
export function hasStarted(state) {
  return state.moves > 0 || state.undos > 0 || state.history.length > 0
}

/** Empezada y sin ganar: abandonarla o reiniciarla cuenta como perdida. */
export function isInProgress(state) {
  return Boolean(state) && hasStarted(state) && !isWon(state)
}

export function canUndo(state) {
  return state.history.length > 0 && !isWon(state)
}

/** ¿Se puede mover el grupo que empieza en columns[from][index] a la columna `to`? */
export function canMove(state, from, index, to) {
  if (isWon(state) || from === to) return false
  const source = state.columns[from]
  const target = state.columns[to]
  if (!source || !target) return false
  if (!canPickUp(source, index)) return false
  return canDrop(source.slice(index), target)
}

/** Cuántas cartas hay en las columnas (sin contar el mazo ni las escaleras retiradas). */
export function cardsOnTable(state) {
  return state.columns.reduce((sum, column) => sum + column.length, 0)
}

/**
 * Indica si se puede repartir y, si no, por qué:
 * { ok: true } | { ok: false, reason: 'empty-column' | 'no-stock' | 'won' }
 *
 * Con columnas vacías no se reparte, salvo que en la mesa queden menos
 * cartas que columnas: ahí es imposible llenarlas todas y la partida
 * quedaría trabada.
 */
export function canDeal(state) {
  if (isWon(state)) return { ok: false, reason: 'won' }
  if (state.stock.length < DEAL_SIZE) return { ok: false, reason: 'no-stock' }
  const hasEmpty = state.columns.some((column) => column.length === 0)
  if (hasEmpty && cardsOnTable(state) >= COLUMN_COUNT) {
    return { ok: false, reason: 'empty-column' }
  }
  return { ok: true }
}

/**
 * ¿Queda algún movimiento de cartas posible? No cuenta mover una columna
 * entera a una vacía, que deja la mesa igual. Solo dice si hay alguno, nunca
 * cuál: el juego no sugiere jugadas.
 */
export function hasAnyMove(state) {
  if (isWon(state)) return false
  const { columns } = state
  for (let from = 0; from < columns.length; from++) {
    const source = columns[from]
    for (let index = source.length - 1; index >= 0 && canPickUp(source, index); index--) {
      for (let to = 0; to < columns.length; to++) {
        if (index === 0 && columns[to].length === 0) continue
        if (canMove(state, from, index, to)) return true
      }
    }
  }
  return false
}

/** Sin movimientos ni repartos: la partida no puede seguir (salvo deshaciendo). */
export function isStuck(state) {
  return !isWon(state) && !hasAnyMove(state) && !canDeal(state).ok
}

// ---------- Acciones ----------

function snapshot(state) {
  return { columns: state.columns, stock: state.stock, completed: state.completed }
}

/** Retira las escaleras completas de las columnas indicadas. */
function settleColumns(columns, completed, indexes) {
  const nextColumns = [...columns]
  const nextCompleted = [...completed]
  for (const i of indexes) {
    const { column, removed } = removeCompletedRuns(nextColumns[i])
    nextColumns[i] = column
    nextCompleted.push(...removed)
  }
  return { columns: nextColumns, completed: nextCompleted }
}

export function moveCards(state, from, index, to) {
  if (!canMove(state, from, index, to)) return state

  const source = state.columns[from]
  const group = source.slice(index)
  const columns = [...state.columns]
  columns[from] = flipTop(source.slice(0, index))
  columns[to] = [...state.columns[to], ...group]

  // Solo la columna de destino puede haber completado una escalera.
  const settled = settleColumns(columns, state.completed, [to])

  return {
    ...state,
    ...settled,
    moves: state.moves + 1,
    history: [...state.history, snapshot(state)],
  }
}

export function deal(state) {
  if (!canDeal(state).ok) return state

  const dealt = state.stock.slice(-DEAL_SIZE)
  const columns = state.columns.map((column, i) => [...column, { ...dealt[i], faceUp: true }])
  const allColumns = columns.map((_, i) => i)
  const settled = settleColumns(columns, state.completed, allColumns)

  return {
    ...state,
    ...settled,
    stock: state.stock.slice(0, -DEAL_SIZE),
    history: [...state.history, snapshot(state)],
  }
}

export function undo(state) {
  if (!canUndo(state)) return state
  const previous = state.history[state.history.length - 1]
  return {
    ...state,
    ...previous,
    undos: state.undos + 1,
    history: state.history.slice(0, -1),
  }
}
