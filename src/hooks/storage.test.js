import { describe, expect, it } from 'vitest'
import { newGame } from '../game/game.js'
import { emptyStats, syncStats } from '../game/stats.js'
import { playRandom } from '../game/testPlay.js'
import { DEFAULT_APPEARANCE } from '../styles/appearance.js'
import { DEFAULT_OPTIONS } from './options.js'
import {
  APPEARANCE_KEY,
  GAME_KEY,
  MUTED_KEY,
  OPTIONS_KEY,
  STATS_KEY,
  loadAppearance,
  loadMuted,
  loadOptions,
  loadSession,
  loadStats,
  migrateLegacyKeys,
  saveAppearance,
  saveMuted,
  saveOptions,
  saveSession,
  saveStats,
} from './storage.js'

/**
 * localStorage de mentira, con un límite de caracteres como el de verdad
 * (se puede cambiar después con storage.quota). Al pasarse tira el mismo
 * error que el navegador.
 */
function fakeStorage(quota = Infinity) {
  const items = new Map()
  const used = () => [...items].reduce((sum, [k, v]) => sum + k.length + v.length, 0)
  return {
    quota,
    used,
    getItem: (key) => (items.has(key) ? items.get(key) : null),
    setItem(key, value) {
      const text = String(value)
      const before = items.get(key)
      items.set(key, text)
      if (used() > this.quota) {
        if (before === undefined) items.delete(key)
        else items.set(key, before)
        const error = new Error('Sin lugar')
        error.name = 'QuotaExceededError'
        throw error
      }
    },
    removeItem: (key) => items.delete(key),
  }
}

/** localStorage que no deja hacer nada (como en algunos modos privados). */
const blockedStorage = {
  getItem() {
    throw new Error('SecurityError')
  },
  setItem() {
    throw new Error('SecurityError')
  },
  removeItem() {
    throw new Error('SecurityError')
  },
}

describe('guardado de la partida', () => {
  it('guarda y vuelve a leer la partida con su tiempo e historial', () => {
    const storage = fakeStorage()
    const game = playRandom({ seed: 3, steps: 150 })
    expect(saveSession({ game, elapsedMs: 42_000 }, { storage })).toBe(game.history.length)
    expect(loadSession(storage)).toEqual({ game, elapsedMs: 42_000 })
  })

  it('sin nada guardado devuelve null', () => {
    expect(loadSession(fakeStorage())).toBeNull()
  })

  it('con JSON roto devuelve null', () => {
    const storage = fakeStorage()
    storage.setItem(GAME_KEY, '{"v":1,"difficulty":')
    expect(loadSession(storage)).toBeNull()
  })

  it('con datos que no son una partida devuelve null', () => {
    const storage = fakeStorage()
    storage.setItem(GAME_KEY, JSON.stringify({ v: 1, hola: 'mundo' }))
    expect(loadSession(storage)).toBeNull()
  })

  it('sin localStorage (o bloqueado) no se rompe', () => {
    const session = { game: newGame('easy', 1), elapsedMs: 0 }
    expect(loadSession(null)).toBeNull()
    expect(loadSession(blockedStorage)).toBeNull()
    expect(saveSession(session, { storage: null })).toBe(-1)
    expect(saveSession(session, { storage: blockedStorage })).toBe(-1)
  })
})

describe('localStorage lleno', () => {
  const game = playRandom({ difficulty: 'hard', seed: 8, steps: 400 })
  const session = { game, elapsedMs: 1000 }
  const fullSize = GAME_KEY.length + JSON.stringify(loadableData()).length

  function loadableData() {
    // Tamaño de la partida guardada completa, para armar límites a medida.
    const storage = fakeStorage()
    saveSession(session, { storage })
    return JSON.parse(storage.getItem(GAME_KEY))
  }

  it('si no entra todo, guarda la partida con menos historial y se puede seguir', () => {
    const storage = fakeStorage(fullSize - 200)
    const kept = saveSession(session, { storage })
    expect(kept).toBeGreaterThan(0)
    expect(kept).toBeLessThan(game.history.length)

    const loaded = loadSession(storage)
    expect(loaded.game.columns).toEqual(game.columns)
    expect(loaded.game.stock).toEqual(game.stock)
    expect(loaded.game.moves).toBe(game.moves)
    expect(loaded.elapsedMs).toBe(1000)
    // Se quedan las fotos más recientes: deshacer sigue andando desde donde estaba.
    expect(loaded.game.history).toEqual(game.history.slice(-kept))
  })

  it('si casi no hay lugar, la guarda sin historial', () => {
    const noHistory = GAME_KEY.length + JSON.stringify({ ...loadableData(), history: [] }).length
    const storage = fakeStorage(noHistory + 5)
    expect(saveSession(session, { storage })).toBe(0)
    const loaded = loadSession(storage)
    expect(loaded.game.history).toEqual([])
    expect(loaded.game.columns).toEqual(game.columns)
  })

  it('si no entra ni sin historial, no tira error y borra la partida vieja', () => {
    const storage = fakeStorage()
    saveSession({ game: newGame('easy', 1), elapsedMs: 0 }, { storage })
    expect(loadSession(storage)).not.toBeNull()

    storage.quota = 100 // Por ejemplo, otra página del mismo sitio ocupó casi todo.
    expect(() => saveSession(session, { storage })).not.toThrow()
    expect(saveSession(session, { storage })).toBe(-1)
    // No queda una partida vieja que se retome por error.
    expect(loadSession(storage)).toBeNull()
  })

  it('maxHistory evita volver a probar tamaños que ya no entraron', () => {
    const storage = fakeStorage()
    let writes = 0
    const setItem = storage.setItem
    storage.setItem = (key, value) => {
      writes++
      setItem.call(storage, key, value)
    }
    expect(saveSession(session, { storage, maxHistory: 7 })).toBe(7)
    expect(writes).toBe(1)
    expect(loadSession(storage).game.history).toHaveLength(7)
  })
})

describe('guardado de estadísticas', () => {
  const stats = syncStats(emptyStats(), { ...newGame('easy', 1), moves: 1 }, 0)

  it('guarda y vuelve a leer', () => {
    const storage = fakeStorage()
    expect(saveStats(stats, storage)).toEqual({ ok: true, madeRoom: false })
    expect(loadStats(storage)).toEqual(stats)
  })

  it('sin nada guardado, o con JSON roto, empieza de cero', () => {
    const storage = fakeStorage()
    expect(loadStats(storage)).toEqual(emptyStats())
    storage.setItem(STATS_KEY, 'no es JSON')
    expect(loadStats(storage)).toEqual(emptyStats())
  })

  it('sin localStorage no se rompe', () => {
    expect(loadStats(blockedStorage)).toEqual(emptyStats())
    expect(saveStats(stats, blockedStorage).ok).toBe(false)
    expect(saveStats(stats, null).ok).toBe(false)
  })

  it('si no entran, tienen prioridad sobre la partida guardada', () => {
    const game = playRandom({ seed: 6, steps: 200 })
    const storage = fakeStorage(6000)
    expect(saveSession({ game, elapsedMs: 0 }, { storage })).toBeGreaterThanOrEqual(0)
    // Llenar justo hasta el límite con la partida.
    storage.setItem('relleno', 'x'.repeat(6000 - storage.used() - 'relleno'.length))

    const result = saveStats(stats, storage)
    expect(result).toEqual({ ok: true, madeRoom: true })
    expect(loadStats(storage)).toEqual(stats)
    expect(storage.getItem(GAME_KEY)).toBeNull()

    // Después se vuelve a guardar la partida con lo que quepa.
    storage.removeItem('relleno')
    expect(saveSession({ game, elapsedMs: 0 }, { storage })).toBeGreaterThanOrEqual(0)
    expect(loadSession(storage)).not.toBeNull()
  })
})

describe('paso de "Spider retro" a Eitlegs', () => {
  it('la partida, las estadísticas y el silencio guardados con las claves viejas siguen andando', () => {
    const old = fakeStorage()
    const game = playRandom({ seed: 5, steps: 80 })
    const stats = syncStats(emptyStats(), game, 1000)
    // Lo que había guardado la versión anterior.
    const reference = fakeStorage()
    saveSession({ game, elapsedMs: 9000 }, { storage: reference })
    old.setItem('spider-retro:game', reference.getItem(GAME_KEY))
    old.setItem('spider-retro:stats', JSON.stringify(stats))
    old.setItem('spider-retro:muted', '1')
    old.setItem('spider-retro:theme', 'arcade')

    migrateLegacyKeys(old)

    expect(loadSession(old)).toEqual({ game, elapsedMs: 9000 })
    expect(loadStats(old)).toEqual(stats)
    expect(loadMuted(old)).toBe(true)
    for (const key of ['spider-retro:game', 'spider-retro:stats', 'spider-retro:muted', 'spider-retro:theme']) {
      expect(old.getItem(key)).toBeNull()
    }
  })

  it('si ya hay datos con la clave nueva, mandan los nuevos', () => {
    const storage = fakeStorage()
    storage.setItem('spider-retro:muted', '1')
    storage.setItem(MUTED_KEY, '0')
    migrateLegacyKeys(storage)
    expect(loadMuted(storage)).toBe(false)
    expect(storage.getItem('spider-retro:muted')).toBeNull()
  })

  it('con el almacenamiento casi lleno no pierde la partida', () => {
    const reference = fakeStorage()
    saveSession({ game: playRandom({ seed: 2, steps: 200 }), elapsedMs: 0 }, { storage: reference })
    const text = reference.getItem(GAME_KEY)
    // Entra una sola copia: no se puede escribir la nueva antes de borrar la vieja.
    const storage = fakeStorage('spider-retro:game'.length + text.length + 10)
    storage.setItem('spider-retro:game', text)
    migrateLegacyKeys(storage)
    expect(storage.getItem(GAME_KEY)).toBe(text)
  })

  it('sin localStorage (o bloqueado) no se rompe', () => {
    expect(() => migrateLegacyKeys(null)).not.toThrow()
    expect(() => migrateLegacyKeys(blockedStorage)).not.toThrow()
  })
})

describe('apariencia y silencio', () => {
  it('guarda y vuelve a leer la madera y el dorso', () => {
    const storage = fakeStorage()
    saveAppearance({ wood: 'roble', back: 'bordo' }, storage)
    expect(loadAppearance(storage)).toEqual({ wood: 'roble', back: 'bordo' })
  })

  it('sin nada guardado, con datos dañados o desconocidos, usa ébano y azul marino', () => {
    const storage = fakeStorage()
    expect(loadAppearance(storage)).toEqual(DEFAULT_APPEARANCE)
    storage.setItem(APPEARANCE_KEY, '{roto')
    expect(loadAppearance(storage)).toEqual(DEFAULT_APPEARANCE)
    storage.setItem(APPEARANCE_KEY, JSON.stringify({ wood: 'pino', back: 'verde' }))
    expect(loadAppearance(storage)).toEqual({ wood: 'ebano', back: 'verde' })
    expect(loadAppearance(blockedStorage)).toEqual(DEFAULT_APPEARANCE)
  })

  it('el silencio se recuerda', () => {
    const storage = fakeStorage()
    expect(loadMuted(storage)).toBe(false)
    saveMuted(true, storage)
    expect(loadMuted(storage)).toBe(true)
    expect(saveMuted(true, blockedStorage)).toBe(false)
  })
})

describe('opciones guardadas', () => {
  it('se guardan y se leen iguales', () => {
    const storage = fakeStorage()
    const options = { ...DEFAULT_OPTIONS, volume: 40, animations: 'rapida', stockSide: 'left' }
    expect(saveOptions(options, storage)).toBe(true)
    expect(loadOptions(storage)).toEqual(options)
  })

  it('sin nada guardado, o con datos dañados, vuelven las de siempre', () => {
    const storage = fakeStorage()
    expect(loadOptions(storage)).toEqual(DEFAULT_OPTIONS)
    storage.setItem(OPTIONS_KEY, '{roto')
    expect(loadOptions(storage)).toEqual(DEFAULT_OPTIONS)
  })

  it('sin localStorage el juego sigue con las de siempre', () => {
    expect(loadOptions(null)).toEqual(DEFAULT_OPTIONS)
    expect(saveOptions(DEFAULT_OPTIONS, null)).toBe(false)
  })
})
