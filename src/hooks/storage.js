// Lectura y escritura en localStorage, sin que un error rompa el juego.
// localStorage puede no estar (modo privado, permisos), tener datos dañados o
// estar lleno. En todos los casos el juego sigue: a lo sumo no se recuerda algo.
//
// Cada función recibe el almacenamiento como parámetro (por defecto
// localStorage) para poder probarlas con uno de mentira.

import { deserializeSession, serializeSession } from '../game/save.js'
import { emptyStats, readStats } from '../game/stats.js'
import { readAppearance } from '../styles/appearance.js'
import { readOptions } from './options.js'

export const GAME_KEY = 'eitlegs:game'
export const STATS_KEY = 'eitlegs:stats'
export const MUTED_KEY = 'eitlegs:muted'
export const APPEARANCE_KEY = 'eitlegs:appearance'
export const OPTIONS_KEY = 'eitlegs:options'

// Antes de llamarse Eitlegs, el juego se llamaba "Spider retro" y guardaba
// con estas claves. El estilo elegido ya no existe: esa se borra.
export const LEGACY_KEYS = {
  'spider-retro:game': GAME_KEY,
  'spider-retro:stats': STATS_KEY,
  'spider-retro:muted': MUTED_KEY,
}
export const OBSOLETE_KEYS = ['spider-retro:theme']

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

function readText(storage, key) {
  try {
    return storage?.getItem(key) ?? null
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

// ---------- Claves viejas ----------

/**
 * Pasa lo guardado con las claves de "Spider retro" a las de Eitlegs, para no
 * perder la partida, las estadísticas ni el silencio. Se llama una vez, al
 * abrir el juego. Si con la clave nueva ya hay algo, manda lo nuevo.
 *
 * Primero borra la clave vieja y después escribe la nueva, así no ocupa el
 * doble de lugar; si la nueva no entrara, vuelve a escribir la vieja (que sí
 * entraba) para probar otra vez la próxima.
 */
export function migrateLegacyKeys(storage = browserStorage()) {
  if (!storage) return
  for (const [oldKey, newKey] of Object.entries(LEGACY_KEYS)) {
    const text = readText(storage, oldKey)
    if (text === null) continue
    removeKey(storage, oldKey)
    if (readText(storage, newKey) !== null) continue
    if (!writeText(storage, newKey, text)) writeText(storage, oldKey, text)
  }
  for (const key of OBSOLETE_KEYS) removeKey(storage, key)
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

// ---------- Apariencia (madera y dorso) ----------

export function loadAppearance(storage = browserStorage()) {
  return readAppearance(readJSON(storage, APPEARANCE_KEY))
}

export function saveAppearance(appearance, storage = browserStorage()) {
  return writeText(storage, APPEARANCE_KEY, JSON.stringify(appearance))
}

// ---------- Silencio ----------

export function loadMuted(storage = browserStorage()) {
  return readText(storage, MUTED_KEY) === '1'
}

export function saveMuted(muted, storage = browserStorage()) {
  return writeText(storage, MUTED_KEY, muted ? '1' : '0')
}

// ---------- Opciones ----------

export function loadOptions(storage = browserStorage()) {
  return readOptions(readJSON(storage, OPTIONS_KEY))
}

export function saveOptions(options, storage = browserStorage()) {
  return writeText(storage, OPTIONS_KEY, JSON.stringify(options))
}
