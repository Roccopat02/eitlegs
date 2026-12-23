import { describe, expect, it } from 'vitest'
import { deal, newGame, restartGame } from './game.js'
import { deserializeSession, serializeSession } from './save.js'
import { STATS_VERSION, clearStats, compareWithRecords, emptyStats, gameId, readStats, recordBeforeWin, syncStats, winRate } from './stats.js'
import { makeState } from './testUtils.js'

// Partidas de mentira: lo único que mira syncStats es si empezó, si se ganó,
// los movimientos, el puntaje y la identidad (dificultad + semilla).
const ALL_RUNS = ['spades', 'spades', 'spades', 'spades', 'spades', 'spades', 'spades', 'spades']

function fresh(difficulty = 'easy', seed = 1) {
  return makeState({ difficulty, seed })
}

function started(difficulty = 'easy', seed = 1, moves = 1) {
  return makeState({ difficulty, seed, moves })
}

function won(difficulty = 'easy', seed = 1, moves = 100) {
  const completed = difficulty === 'easy' ? ALL_RUNS : ['spades', 'spades', 'spades', 'spades', 'hearts', 'hearts', 'hearts', 'hearts']
  return makeState({ difficulty, seed, moves, completed })
}

/** Aplica una serie de estados de partida, como haría la app acción tras acción. */
function playThrough(stats, steps) {
  return steps.reduce((acc, [game, elapsedMs = 0]) => syncStats(acc, game, elapsedMs), stats)
}

describe('cuándo cuenta una partida', () => {
  it('una partida sin acciones no cuenta', () => {
    const stats = syncStats(emptyStats(), fresh(), 0)
    expect(stats.byDifficulty.easy.played).toBe(0)
    expect(stats.current).toBeNull()
  })

  it('cuenta como jugada desde la primera acción', () => {
    const stats = syncStats(emptyStats(), started(), 0)
    expect(stats.byDifficulty.easy.played).toBe(1)
    expect(stats.byDifficulty.easy.won).toBe(0)
    expect(stats.current).toEqual({ id: 'easy:1', difficulty: 'easy', done: false })
  })

  it('las acciones siguientes de la misma partida no vuelven a contarla', () => {
    const stats = playThrough(emptyStats(), [[started('easy', 1, 1)], [started('easy', 1, 2)], [started('easy', 1, 3)]])
    expect(stats.byDifficulty.easy.played).toBe(1)
  })

  it('si no cambia nada devuelve el mismo objeto', () => {
    const once = syncStats(emptyStats(), started(), 0)
    expect(syncStats(once, started('easy', 1, 5), 1000)).toBe(once)
  })

  it('ganar suma la victoria, la racha y los récords', () => {
    const stats = playThrough(emptyStats(), [[started()], [won('easy', 1, 120), 90_000]])
    expect(stats.byDifficulty.easy).toEqual({
      played: 1,
      won: 1,
      streak: 1,
      bestStreak: 1,
      bestScore: 500 - 120 + 800,
      bestTime: 90_000,
      fewestMoves: 120,
    })
    expect(stats.current.done).toBe(true)
  })

  it('una victoria no se cuenta dos veces aunque se siga mirando la partida ganada', () => {
    const stats = playThrough(emptyStats(), [[started()], [won()], [won()], [won()]])
    expect(stats.byDifficulty.easy.won).toBe(1)
    expect(stats.byDifficulty.easy.played).toBe(1)
  })

  it('empezar otra sin ganar la anterior es derrota y corta la racha', () => {
    let stats = playThrough(emptyStats(), [[started('easy', 1)], [won('easy', 1)], [started('easy', 2)], [won('easy', 2)]])
    expect(stats.byDifficulty.easy.streak).toBe(2)

    stats = playThrough(stats, [[started('easy', 3)], [fresh('easy', 4)]])
    expect(stats.byDifficulty.easy).toMatchObject({ played: 3, won: 2, streak: 0, bestStreak: 2 })
    expect(stats.current).toBeNull()
  })

  it('pasar a otra partida después de ganar no es derrota', () => {
    const stats = playThrough(emptyStats(), [[started()], [won()], [fresh('easy', 2)]])
    expect(stats.byDifficulty.easy.streak).toBe(1)
  })

  it('la derrota se anota en la dificultad de la partida abandonada', () => {
    let stats = playThrough(emptyStats(), [[started('hard', 1)], [won('hard', 1)], [started('hard', 2)]])
    stats = syncStats(stats, fresh('easy', 3), 0)
    expect(stats.byDifficulty.hard.streak).toBe(0)
    expect(stats.byDifficulty.easy.played).toBe(0)
  })

  it('si al abrir no hay partida guardada (o estaba dañada), la que estaba en curso es derrota', () => {
    let stats = playThrough(emptyStats(), [[started('easy', 1)], [won('easy', 1)], [started('easy', 2)]])
    stats = syncStats(stats, null, 0)
    expect(stats.byDifficulty.easy).toMatchObject({ played: 2, won: 1, streak: 0 })
  })

  it('los récords se quedan con lo mejor de cada uno', () => {
    const stats = playThrough(emptyStats(), [
      [started('easy', 1)],
      [won('easy', 1, 200), 60_000],
      [started('easy', 2)],
      [won('easy', 2, 150), 80_000],
    ])
    expect(stats.byDifficulty.easy).toMatchObject({
      bestScore: 500 - 150 + 800,
      bestTime: 60_000,
      fewestMoves: 150,
    })
  })
})

describe('una partida guardada que se sigue después', () => {
  it('no se cuenta dos veces como jugada', () => {
    // Primer día: se empieza y se guarda.
    const game = { ...newGame('medium', 77), moves: 3 }
    let stats = syncStats(emptyStats(), game, 0)
    const savedGame = JSON.stringify(serializeSession({ game, elapsedMs: 5000 }))
    const savedStats = JSON.stringify(stats)

    // Otro día: se lee todo y se sigue jugando.
    const loaded = deserializeSession(JSON.parse(savedGame))
    stats = syncStats(readStats(JSON.parse(savedStats)), loaded.game, loaded.elapsedMs)
    stats = syncStats(stats, { ...loaded.game, moves: 4 }, 6000)

    expect(gameId(loaded.game)).toBe(gameId(game))
    expect(stats.byDifficulty.medium.played).toBe(1)
  })

  it('ni se cuenta dos veces como ganada', () => {
    let stats = playThrough(emptyStats(), [[started()], [won()]])
    stats = readStats(JSON.parse(JSON.stringify(stats)))
    stats = syncStats(stats, won(), 0)
    expect(stats.byDifficulty.easy).toMatchObject({ played: 1, won: 1 })
  })
})

describe('borrar todo', () => {
  it('deja todo en cero', () => {
    const stats = clearStats(null)
    expect(stats).toEqual(emptyStats())
  })

  it('la partida en curso no vuelve a aparecer como jugada ni cuenta si se gana', () => {
    let stats = clearStats(started())
    stats = playThrough(stats, [[started('easy', 1, 2)], [won()]])
    expect(stats.byDifficulty.easy).toMatchObject({ played: 0, won: 0, streak: 0 })
  })

  it('abandonarla después de borrar tampoco cuenta como derrota', () => {
    // Se borra todo con la partida 2 en curso, y después se empieza la 3.
    let stats = clearStats(started('easy', 2))
    stats = syncStats(stats, fresh('easy', 3), 0)
    expect(stats.byDifficulty.easy).toMatchObject({ played: 0, streak: 0 })
    expect(stats.current).toBeNull()
  })
})

describe('porcentaje', () => {
  it('redondea y no divide por cero', () => {
    expect(winRate({ played: 0, won: 0 })).toBe(0)
    expect(winRate({ played: 3, won: 1 })).toBe(33)
    expect(winRate({ played: 3, won: 2 })).toBe(67)
  })
})

describe('estadísticas guardadas dañadas', () => {
  const good = () => JSON.parse(JSON.stringify(playThrough(emptyStats(), [[started('easy', 1)], [won('easy', 1)], [started('hard', 2)]])))

  it('lo que está bien se lee igual', () => {
    const data = good()
    expect(readStats(data)).toEqual(data)
  })

  it.each([
    ['nada', null],
    ['un texto', 'hola'],
    ['un arreglo', []],
    ['otra versión', { v: STATS_VERSION + 1 }],
  ])('si lo guardado es %s, empieza de cero', (_, data) => {
    expect(readStats(data)).toEqual(emptyStats())
  })

  it.each([
    ['un número negativo', { played: -1 }],
    ['un texto en vez de número', { won: '1' }],
    ['más ganadas que jugadas', { won: 9 }],
    ['una racha mayor que las ganadas', { streak: 5, bestStreak: 5 }],
    ['un récord con decimales', { bestScore: 10.5 }],
  ])('con %s en una dificultad, solo esa vuelve a cero', (_, damage) => {
    const data = good()
    data.byDifficulty.easy = { ...data.byDifficulty.easy, ...damage }
    const stats = readStats(data)
    expect(stats.byDifficulty.easy).toEqual(emptyStats().byDifficulty.easy)
    expect(stats.byDifficulty.hard).toEqual(data.byDifficulty.hard)
  })

  it('si falta una dificultad, esa empieza en cero', () => {
    const data = good()
    delete data.byDifficulty.medium
    expect(readStats(data).byDifficulty.medium).toEqual(emptyStats().byDifficulty.medium)
  })

  it('una partida en curso dañada se descarta', () => {
    const data = good()
    data.current = { id: 5, difficulty: 'easy', done: false }
    expect(readStats(data).current).toBeNull()
    data.current = { id: 'x', difficulty: 'imposible', done: false }
    expect(readStats(data).current).toBeNull()
  })
})

describe('reiniciar el mismo reparto', () => {
  it('cada intento tiene su propia identidad', () => {
    expect(gameId(makeState({ difficulty: 'hard', seed: 3 }))).toBe('hard:3')
    expect(gameId(makeState({ difficulty: 'hard', seed: 3, attempt: 2 }))).toBe('hard:3:2')
  })

  it('el intento abandonado cuenta como perdido y el nuevo como otra partida', () => {
    const first = deal(newGame('easy', 5))
    let stats = syncStats(emptyStats(), first, 1000)
    const again = restartGame(first)
    stats = syncStats(stats, again, 0)
    // Todavía no jugó el nuevo intento: solo cuenta el primero.
    expect(stats.byDifficulty.easy.played).toBe(1)
    stats = syncStats(stats, deal(again), 0)
    expect(stats.byDifficulty.easy.played).toBe(2)
    expect(stats.byDifficulty.easy.won).toBe(0)
  })
})

describe('récords en la pantalla de victoria', () => {
  it('al ganar, devuelve los récords de antes de esa victoria', () => {
    const before = playThrough(emptyStats(), [[won('easy', 1, 120), 90_000], [started('easy', 2)]])
    const after = syncStats(before, won('easy', 2, 100), 80_000)
    expect(recordBeforeWin(before, after)).toEqual(before.byDifficulty.easy)
    expect(recordBeforeWin(before, after).fewestMoves).toBe(120)
  })

  it('sin victoria nueva no devuelve nada', () => {
    const a = syncStats(emptyStats(), started('easy', 1, 1), 0)
    const b = syncStats(a, started('easy', 1, 2), 0)
    expect(recordBeforeWin(a, b)).toBeNull()
    // Mirar la partida ya ganada tampoco es otra victoria.
    const w = syncStats(b, won('easy', 1), 0)
    expect(recordBeforeWin(w, syncStats(w, won('easy', 1), 0))).toBeNull()
  })

  it('borrar las estadísticas con la partida en curso no es ganar', () => {
    const a = syncStats(emptyStats(), started('easy', 1), 0)
    expect(recordBeforeWin(a, clearStats(started('easy', 1)))).toBeNull()
  })

  it('compara cada dato con su récord; el empate no es récord nuevo', () => {
    const previous = { bestScore: 700, bestTime: 300_000, fewestMoves: 150 }
    const r = compareWithRecords({ score: 720, time: 300_000, moves: 160 }, previous)
    expect(r.score).toEqual({ value: 720, best: 700, isRecord: true })
    expect(r.time).toEqual({ value: 300_000, best: 300_000, isRecord: false })
    expect(r.moves).toEqual({ value: 160, best: 150, isRecord: false })
  })

  it('la primera victoria es récord en todo', () => {
    const r = compareWithRecords({ score: 600, time: 1000, moves: 90 }, { bestScore: null, bestTime: null, fewestMoves: null })
    expect([r.score.isRecord, r.time.isRecord, r.moves.isRecord]).toEqual([true, true, true])
  })
})
