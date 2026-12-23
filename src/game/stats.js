// Estadísticas y récords por dificultad. Funciones puras.
//
// Cuándo cuenta una partida:
// - Como jugada, desde su primera acción.
// - Como ganada, al retirar las 8 escaleras.
// - Como derrota, si se empieza otra antes de ganarla (o si se perdió el guardado).
//
// Para no contar dos veces la misma partida (por ejemplo, una guardada que se
// sigue otro día), las estadísticas recuerdan cuál es la partida en curso
// (`current`) con un identificador. syncStats se puede llamar después de cada
// acción, las veces que sea: si la partida ya se contó, no cambia nada.

import { DIFFICULTIES } from './cards.js'
import { getScore, hasStarted, isWon } from './game.js'

export const STATS_VERSION = 1
export const DIFFICULTY_IDS = Object.keys(DIFFICULTIES)

/**
 * Identificador de una partida: con la dificultad y la semilla se repite
 * exacta. Si se reinició el mismo reparto después de empezarlo, el número de
 * intento lo distingue: cada intento cuenta como una partida aparte.
 */
export function gameId(game) {
  const base = `${game.difficulty}:${game.seed}`
  return game.attempt ? `${base}:${game.attempt}` : base
}

function emptyRecord() {
  return {
    played: 0,
    won: 0,
    streak: 0,
    bestStreak: 0,
    bestScore: null,
    bestTime: null, // milisegundos
    fewestMoves: null,
  }
}

/**
 * current: la última partida contada como jugada.
 * { id, difficulty, done } donde done indica que ya no puede cambiar las
 * estadísticas (porque se ganó o porque se borraron las estadísticas con ella en curso).
 */
export function emptyStats() {
  const byDifficulty = {}
  for (const id of DIFFICULTY_IDS) byDifficulty[id] = emptyRecord()
  return { v: STATS_VERSION, byDifficulty, current: null }
}

function updateRecord(stats, difficulty, change) {
  const record = stats.byDifficulty[difficulty]
  return {
    ...stats,
    byDifficulty: { ...stats.byDifficulty, [difficulty]: { ...record, ...change(record) } },
  }
}

function better(best, value, isBetter) {
  return best === null || isBetter(value, best) ? value : best
}

/**
 * Pone las estadísticas al día con la partida actual (o null si no hay).
 * Devuelve el mismo objeto si no hubo cambios.
 */
export function syncStats(stats, game, elapsedMs) {
  let next = stats
  const id = game ? gameId(game) : null

  // 1. La partida contada ya no es la actual y no se ganó: es derrota.
  if (next.current && next.current.id !== id) {
    if (!next.current.done) {
      next = updateRecord(next, next.current.difficulty, () => ({ streak: 0 }))
    }
    next = { ...next, current: null }
  }
  if (!game) return next

  // 2. Primera acción de una partida nueva: cuenta como jugada.
  if (!next.current && hasStarted(game)) {
    next = updateRecord(next, game.difficulty, (r) => ({ played: r.played + 1 }))
    next = { ...next, current: { id, difficulty: game.difficulty, done: false } }
  }

  // 3. Victoria de la partida contada.
  if (next.current && !next.current.done && isWon(game)) {
    const score = getScore(game)
    const time = Math.round(elapsedMs)
    next = updateRecord(next, game.difficulty, (r) => ({
      won: r.won + 1,
      streak: r.streak + 1,
      bestStreak: Math.max(r.bestStreak, r.streak + 1),
      bestScore: better(r.bestScore, score, (a, b) => a > b),
      bestTime: better(r.bestTime, time, (a, b) => a < b),
      fewestMoves: better(r.fewestMoves, game.moves, (a, b) => a < b),
    }))
    next = { ...next, current: { ...next.current, done: true } }
  }

  return next
}

/**
 * Borra todo. Si hay una partida empezada, queda afuera de las estadísticas
 * nuevas: si no, aparecería de nuevo como jugada apenas se borra.
 */
export function clearStats(game) {
  const stats = emptyStats()
  if (game && hasStarted(game)) {
    stats.current = { id: gameId(game), difficulty: game.difficulty, done: true }
  }
  return stats
}

/** Porcentaje de partidas ganadas, de 0 a 100 (redondeado). */
export function winRate(record) {
  return record.played === 0 ? 0 : Math.round((record.won / record.played) * 100)
}

// ---------- Lectura de datos guardados ----------

function isCount(value) {
  return Number.isInteger(value) && value >= 0
}

function isOptionalCount(value) {
  return value === null || isCount(value)
}

function readRecord(raw) {
  if (!raw || typeof raw !== 'object') return null
  const { played, won, streak, bestStreak, bestScore, bestTime, fewestMoves } = raw
  if (![played, won, streak, bestStreak].every(isCount)) return null
  if (![bestScore, bestTime, fewestMoves].every(isOptionalCount)) return null
  if (won > played || streak > won || bestStreak > won || streak > bestStreak) return null
  return { played, won, streak, bestStreak, bestScore, bestTime, fewestMoves }
}

function readCurrent(raw) {
  if (raw === null) return null
  if (!raw || typeof raw !== 'object') return null
  const { id, difficulty, done } = raw
  if (typeof id !== 'string' || !DIFFICULTY_IDS.includes(difficulty) || typeof done !== 'boolean') {
    return null
  }
  return { id, difficulty, done }
}

/**
 * Lee estadísticas guardadas. Lo que esté dañado vuelve a cero, por
 * dificultad: un error en "Difícil" no borra lo de "Fácil".
 */
export function readStats(data) {
  const stats = emptyStats()
  if (!data || typeof data !== 'object' || data.v !== STATS_VERSION) return stats
  const byDifficulty = data.byDifficulty && typeof data.byDifficulty === 'object' ? data.byDifficulty : {}
  for (const id of DIFFICULTY_IDS) {
    stats.byDifficulty[id] = readRecord(byDifficulty[id]) ?? emptyRecord()
  }
  stats.current = readCurrent(data.current)
  return stats
}

// ---------- Récords en la pantalla de victoria ----------

/**
 * Si entre `before` y `after` (dos estados de las estadísticas, antes y
 * después de una acción) se ganó la partida contada, devuelve los récords de
 * esa dificultad tal como estaban antes de ganar. Si no, null.
 */
export function recordBeforeWin(before, after) {
  const prev = before.current
  const next = after.current
  if (!prev || !next || prev.done || !next.done || prev.id !== next.id) return null
  // Borrar las estadísticas también marca la partida como terminada, pero
  // sin sumar la victoria: eso no es ganar.
  if (after.byDifficulty[next.difficulty].won !== before.byDifficulty[next.difficulty].won + 1) return null
  return before.byDifficulty[next.difficulty]
}

/**
 * Compara el resultado de una partida ganada ({ score, time, moves }) con los
 * récords que había antes. Para cada dato: su valor, el récord anterior (o
 * null si no había) y si lo superó. Un empate no es récord nuevo.
 */
export function compareWithRecords(result, previous) {
  const metric = (value, best, isBetter) => ({ value, best, isRecord: best === null || isBetter(value, best) })
  return {
    score: metric(result.score, previous.bestScore, (a, b) => a > b),
    time: metric(result.time, previous.bestTime, (a, b) => a < b),
    moves: metric(result.moves, previous.fewestMoves, (a, b) => a < b),
  }
}
