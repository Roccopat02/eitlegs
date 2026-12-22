// Lectura y escritura en localStorage, sin que un error rompa el juego.
// localStorage puede no estar (modo privado, permisos), tener datos dañados o
// estar lleno. En todos los casos el juego sigue: a lo sumo no se recuerda algo.
//
// Cada función recibe el almacenamiento como parámetro (por defecto
// localStorage) para poder probarlas con uno de mentira.

import { deserializeSession, serializeSession } from '../game/save.js'
import { emptyStats, readStats } from '../game/stats.js'

export const GAME_KEY = 'spider-retro:game'
export const STATS_KEY = 'spider-retro:stats'

export function browserStorage() {
  try {
    return globalThis.localStorage ?? null
  } catch {
    return null // Algunos navegadores tiran un error con solo mirarlo.
  }
}

function readJSON(storage, key) {
  try {
    const text = storage?.getItem(key)
    return text ? JSON.parse(text) : null
  } catch {
    return null
  }
}

function writeText(storage, key, text) {
  if (!storage) return false
  try {
    storage.setItem(key, text)
    return true
  } catch {
    return false // Lleno (QuotaExceededError) o sin permiso.
  }
}

// ---------- Partida ----------

/** La partida guardada ({ game, elapsedMs }), o null si no hay o está dañada. */
export function loadSession(storage = browserStorage()) {
  const data = readJSON(storage, GAME_KEY)
  return data === null ? null : deserializeSession(data)
}

/**
 * Guarda la partida con todo el historial que entre. Si no entra, prueba con
 * la mitad de las fotos (las más recientes), y así hasta guardarla sin historial.
 * maxHistory sirve para no volver a probar tamaños que ya se sabe que no entran.
 * Devuelve cuántas fotos se guardaron, o -1 si no se pudo guardar nada.
 */
export function saveSession(session, { storage = browserStorage(), maxHistory = Infinity } = {}) {
  if (!storage) return -1
  let keep = Math.min(session.game.history.length, maxHistory)
  for (;;) {
    if (writeText(storage, GAME_KEY, JSON.stringify(serializeSession(session, keep)))) return keep
    if (keep === 0) break
    keep = Math.floor(keep / 2)
  }
  // Ni siquiera entra sin historial: se borra lo viejo para no retomar una
  // partida que no es la actual.
  removeKey(storage, GAME_KEY)
  return -1
}

function removeKey(storage, key) {
  try {
    storage.removeItem(key)
  } catch {
    // Nada más que hacer.
  }
}

// ---------- Estadísticas ----------

export function loadStats(storage = browserStorage()) {
  const data = readJSON(storage, STATS_KEY)
  return data === null ? emptyStats() : readStats(data)
}

/**
 * Guarda las estadísticas. Ocupan muy poco, pero si justo no entran tienen
 * prioridad: se borra la partida guardada para hacerles lugar (quien llama
 * vuelve a guardar la partida después, con el historial que quepa).
 * Devuelve { ok, madeRoom }.
 */
export function saveStats(stats, storage = browserStorage()) {
  const text = JSON.stringify(stats)
  if (writeText(storage, STATS_KEY, text)) return { ok: true, madeRoom: false }
  if (!storage) return { ok: false, madeRoom: false }
  removeKey(storage, GAME_KEY)
  return { ok: writeText(storage, STATS_KEY, text), madeRoom: true }
}
