import { describe, expect, it } from 'vitest'
import {
  canDeal,
  canMove,
  canUndo,
  deal,
  dealsLeft,
  getScore,
  cardsOnTable,
  hasAnyMove,
  hasStarted,
  isInProgress,
  isStuck,
  isWon,
  moveCards,
  newGame,
  restartGame,
  undo,
} from './game.js'
import { c, makeState, run, stockOf } from './testUtils.js'

const allCards = (state) => [...state.columns.flat(), ...state.stock]

describe('reparto inicial', () => {
  it.each(['easy', 'medium', 'hard'])('en %s reparte 54 cartas y deja 50 en el mazo', (difficulty) => {
    const state = newGame(difficulty, 123)
    expect(state.columns).toHaveLength(10)
    expect(state.columns.map((column) => column.length)).toEqual([6, 6, 6, 6, 5, 5, 5, 5, 5, 5])
    expect(state.columns.flat()).toHaveLength(54)
    expect(state.stock).toHaveLength(50)
    expect(dealsLeft(state)).toBe(5)
    expect(allCards(state)).toHaveLength(104)
    expect(new Set(allCards(state).map((card) => card.id)).size).toBe(104)
  })

  it.each([
    ['easy', ['spades']],
    ['medium', ['hearts', 'spades']],
    ['hard', ['clubs', 'diamonds', 'hearts', 'spades']],
  ])('en %s usa solo los palos que corresponden', (difficulty, suits) => {
    const used = [...new Set(allCards(newGame(difficulty, 5)).map((card) => card.suit))].sort()
    expect(used).toEqual(suits)
  })

  it('solo la última carta de cada columna queda boca arriba', () => {
    const state = newGame('hard', 99)
    for (const column of state.columns) {
      expect(column.slice(0, -1).every((card) => !card.faceUp)).toBe(true)
      expect(column.at(-1).faceUp).toBe(true)
    }
    expect(state.stock.every((card) => !card.faceUp)).toBe(true)
  })

  it('arranca con 500 puntos, sin movimientos ni escaleras', () => {
    const state = newGame('medium', 1)
    expect(getScore(state)).toBe(500)
    expect(state.moves).toBe(0)
    expect(state.completed).toEqual([])
    expect(hasStarted(state)).toBe(false)
    expect(canUndo(state)).toBe(false)
  })

  it('la misma semilla da la misma partida', () => {
    expect(newGame('hard', 2024)).toEqual(newGame('hard', 2024))
  })
})

describe('movimientos', () => {
  it('mueve una carta sobre otra de valor inmediatamente superior', () => {
    const state = makeState({ columns: [[c(7, 'hearts')], [c(8, 'spades')]] })
    const next = moveCards(state, 0, 0, 1)
    expect(next.columns[0]).toEqual([])
    expect(next.columns[1].map((card) => card.rank)).toEqual([8, 7])
    expect(next.moves).toBe(1)
    expect(getScore(next)).toBe(499)
  })

  it('mueve un grupo del mismo palo que llega al final de la columna', () => {
    const state = makeState({ columns: [run(9, 6, 'hearts'), [c(10, 'clubs')]] })
    const next = moveCards(state, 0, 0, 1)
    expect(next.columns[1].map((card) => card.rank)).toEqual([10, 9, 8, 7, 6])
  })

  it('mueve una parte de la escalera desde el medio', () => {
    const state = makeState({ columns: [run(9, 6), [c(8, 'hearts')]] })
    const next = moveCards(state, 0, 2, 1)
    expect(next.columns[0].map((card) => card.rank)).toEqual([9, 8])
    expect(next.columns[1].map((card) => card.rank)).toEqual([8, 7, 6])
  })

  it('cualquier carta o grupo entra en una columna vacía', () => {
    const state = makeState({ columns: [[c(2, 'clubs', false), ...run(5, 3)]] })
    const next = moveCards(state, 0, 1, 4)
    expect(next.columns[4].map((card) => card.rank)).toEqual([5, 4, 3])
  })

  it('da vuelta sola la carta que queda descubierta', () => {
    const hidden = c(12, 'hearts', false)
    const state = makeState({ columns: [[hidden, c(7)], [c(8)]] })
    const next = moveCards(state, 0, 1, 1)
    expect(next.columns[0]).toEqual([{ ...hidden, faceUp: true }])
  })

  it.each([
    ['valor que no corresponde', [[c(7)], [c(9)]], 0, 0, 1],
    ['sobre un as', [[c(2)], [c(1)]], 0, 0, 1],
    ['carta boca abajo', [[c(7, 'spades', false), c(3)], [c(8)]], 0, 0, 1],
    ['grupo de palos mezclados', [[c(7, 'spades'), c(6, 'hearts')], [c(8)]], 0, 0, 1],
    ['a la misma columna', [[c(7)], []], 0, 0, 0],
    ['índice inexistente', [[c(7)], [c(8)]], 0, 3, 1],
    ['columna inexistente', [[c(7)], [c(8)]], 0, 0, 12],
  ])('rechaza un movimiento inválido: %s', (_, columns, from, index, to) => {
    const state = makeState({ columns })
    expect(canMove(state, from, index, to)).toBe(false)
    expect(moveCards(state, from, index, to)).toBe(state)
  })

  it('no modifica el estado anterior', () => {
    const state = makeState({ columns: [[c(5, 'spades', false), c(7)], [c(8)]] })
    const before = JSON.stringify(state)
    moveCards(state, 0, 1, 1)
    expect(JSON.stringify(state)).toBe(before)
  })
})

describe('repartir', () => {
  const fullColumns = () => Array.from({ length: 10 }, () => [c(13, 'spades')])

  it('pone una carta boca arriba en cada columna y no cambia el puntaje', () => {
    const state = makeState({ columns: fullColumns(), stock: stockOf(50), moves: 3 })
    const next = deal(state)
    expect(next.columns.every((column) => column.length === 2)).toBe(true)
    expect(next.columns.every((column) => column.at(-1).faceUp)).toBe(true)
    expect(next.stock).toHaveLength(40)
    expect(dealsLeft(next)).toBe(4)
    expect(getScore(next)).toBe(getScore(state))
    expect(next.moves).toBe(3)
  })

  it('reparte las 50 cartas en 5 tandas y después no deja repartir más', () => {
    let state = makeState({ columns: fullColumns(), stock: stockOf(50) })
    for (let i = 0; i < 5; i++) state = deal(state)
    expect(state.stock).toHaveLength(0)
    expect(canDeal(state)).toEqual({ ok: false, reason: 'no-stock' })
    expect(deal(state)).toBe(state)
  })

  it('se bloquea si hay alguna columna vacía y quedan 10 cartas o más en la mesa', () => {
    const columns = Array.from({ length: 10 }, () => [c(13, 'spades'), c(12, 'hearts')])
    columns[6] = []
    const state = makeState({ columns, stock: stockOf(50) })
    expect(canDeal(state)).toEqual({ ok: false, reason: 'empty-column' })
    expect(deal(state)).toBe(state)
  })

  it('con menos de 10 cartas en la mesa deja repartir aunque haya columnas vacías', () => {
    const columns = [[c(5)], [c(9, 'hearts')], [], [c(1)], [], [c(2, 'clubs')], [], [], [c(13)], []]
    const state = makeState({ columns, stock: stockOf(10) })
    expect(cardsOnTable(state)).toBe(5)
    expect(canDeal(state)).toEqual({ ok: true })
    const next = deal(state)
    expect(next.columns.every((column) => column.length >= 1)).toBe(true)
    expect(cardsOnTable(next)).toBe(15)
  })

  it('con exactamente 10 cartas y una columna vacía no deja repartir', () => {
    const columns = fullColumns()
    columns[0] = []
    columns[1] = [c(13), c(4, 'hearts')]
    const state = makeState({ columns, stock: stockOf(10) })
    expect(cardsOnTable(state)).toBe(10)
    expect(canDeal(state)).toEqual({ ok: false, reason: 'empty-column' })
  })

  it('en una partida nueva se puede repartir', () => {
    expect(canDeal(newGame('easy', 8))).toEqual({ ok: true })
  })

  it('retira una escalera que se completa al repartir', () => {
    const columns = fullColumns()
    columns[3] = run(13, 2, 'hearts')
    const stock = stockOf(10, 'clubs')
    stock[3] = c(1, 'hearts', false) // le toca a la columna 3
    const next = deal(makeState({ columns, stock }))
    expect(next.completed).toEqual(['hearts'])
    expect(next.columns[3]).toEqual([])
  })
})

describe('escaleras completas', () => {
  it('se retiran solas al completarse, suman 100 y dan vuelta la carta de abajo', () => {
    const hidden = c(4, 'clubs', false)
    const state = makeState({ columns: [[hidden, ...run(13, 2)], [c(1)]] })
    const next = moveCards(state, 1, 0, 0)
    expect(next.completed).toEqual(['spades'])
    expect(next.columns[0]).toEqual([{ ...hidden, faceUp: true }])
    expect(next.columns[1]).toEqual([])
    expect(getScore(next)).toBe(500 - 1 + 100)
  })

  it('una escalera de palos mezclados no se retira', () => {
    const state = makeState({ columns: [[...run(13, 2, 'hearts')], [c(1, 'spades')]] })
    const next = moveCards(state, 1, 0, 0)
    expect(next.completed).toEqual([])
    expect(next.columns[0]).toHaveLength(13)
  })
})

describe('victoria', () => {
  it('se gana al retirar la octava escalera', () => {
    const completed = Array(7).fill('spades')
    const state = makeState({ columns: [run(13, 2), [c(1)]], completed })
    expect(isWon(state)).toBe(false)
    const next = moveCards(state, 1, 0, 0)
    expect(next.completed).toHaveLength(8)
    expect(isWon(next)).toBe(true)
    expect(next.columns.every((column) => column.length === 0)).toBe(true)
  })

  it('después de ganar no se puede mover, repartir ni deshacer', () => {
    const won = makeState({
      columns: [[c(5)], [c(6)]],
      stock: stockOf(10),
      completed: Array(8).fill('spades'),
      history: [{ columns: [], stock: [], completed: [] }],
    })
    expect(moveCards(won, 0, 0, 1)).toBe(won)
    expect(canDeal(won)).toEqual({ ok: false, reason: 'won' })
    expect(undo(won)).toBe(won)
  })
})

describe('deshacer', () => {
  it('deshace un movimiento, incluida la carta que se dio vuelta', () => {
    const state = makeState({ columns: [[c(10, 'hearts', false), c(7)], [c(8)]] })
    const moved = moveCards(state, 0, 1, 1)
    const back = undo(moved)
    expect(back.columns).toEqual(state.columns)
    expect(back.columns[0][0].faceUp).toBe(false)
  })

  it('deshacer resta 1 punto y no devuelve el punto del movimiento', () => {
    const state = makeState({ columns: [[c(7)], [c(8)]] })
    const back = undo(moveCards(state, 0, 0, 1))
    expect(getScore(back)).toBe(498)
    expect(back.undos).toBe(1)
  })

  it('deshace un reparto y devuelve las cartas al mazo', () => {
    const state = newGame('hard', 31)
    const dealt = deal(state)
    const back = undo(dealt)
    expect(back.columns).toEqual(state.columns)
    expect(back.stock).toEqual(state.stock)
    expect(dealsLeft(back)).toBe(5)
  })

  it('deshace una escalera retirada y le quita los 100 puntos', () => {
    const state = makeState({ columns: [[c(4, 'clubs', false), ...run(13, 2)], [c(1)]] })
    const completedState = moveCards(state, 1, 0, 0)
    const back = undo(completedState)
    expect(back.completed).toEqual([])
    expect(back.columns).toEqual(state.columns)
    expect(getScore(back)).toBe(498)
  })

  it('es ilimitado hasta el inicio de la partida', () => {
    const start = makeState({ columns: [[c(9)], [c(8)], [c(7)], [c(6)], [c(10)]] })
    let state = start
    state = moveCards(state, 3, 0, 2) // 6 sobre 7
    state = moveCards(state, 2, 0, 1) // 7-6 sobre 8
    state = moveCards(state, 1, 0, 0) // 8-7-6 sobre 9
    state = moveCards(state, 0, 0, 4) // 9..6 sobre 10
    expect(state.history).toHaveLength(4)

    while (canUndo(state)) state = undo(state)
    expect(state.columns).toEqual(start.columns)
    expect(state.history).toEqual([])
    expect(state.moves).toBe(4)
    expect(state.undos).toBe(4)
    expect(undo(state)).toBe(state)
  })

  it('después de deshacer todo la partida sigue contando como jugada', () => {
    const state = makeState({ columns: [[c(7)], [c(8)]] })
    expect(hasStarted(undo(moveCards(state, 0, 0, 1)))).toBe(true)
  })
})

describe('puntaje', () => {
  it('nunca baja de 0', () => {
    expect(getScore(makeState({ moves: 480, undos: 40 }))).toBe(0)
  })

  it('suma 100 por cada escalera retirada', () => {
    expect(getScore(makeState({ moves: 50, completed: ['spades', 'hearts'] }))).toBe(650)
  })
})

describe('sin salida', () => {
  // Diez columnas con una carta arriba que no encaja en ninguna otra.
  const blocked = () => [
    [c(4, 'hearts', false), c(1)],
    [c(3)], [c(5)], [c(7)], [c(9)], [c(11)], [c(13)], [c(3, 'hearts')], [c(5, 'hearts')], [c(7, 'hearts')],
  ]

  it('sin movimientos y sin mazo, la partida queda trabada', () => {
    const state = makeState({ columns: blocked() })
    expect(hasAnyMove(state)).toBe(false)
    expect(isStuck(state)).toBe(true)
  })

  it('si todavía se puede repartir, no está trabada', () => {
    const state = makeState({ columns: blocked(), stock: stockOf(10) })
    expect(hasAnyMove(state)).toBe(false)
    expect(isStuck(state)).toBe(false)
  })

  it('una carta que encaja cuenta como movimiento, aunque sea de otro palo', () => {
    const columns = blocked()
    columns[1] = [c(2, 'hearts')]
    const state = makeState({ columns })
    expect(hasAnyMove(state)).toBe(true)
    expect(isStuck(state)).toBe(false)
  })

  it('con una columna vacía, mover la única carta de otra columna no cuenta; destapar una sí', () => {
    const lone = [[c(3)], [], [c(5)], [c(7)], [c(9)], [c(11)], [c(13)], [c(3, 'hearts')], [c(5, 'hearts')], [c(7, 'hearts')]]
    expect(hasAnyMove(makeState({ columns: lone }))).toBe(false)
    lone[0] = [c(10, 'clubs', false), c(3)]
    expect(hasAnyMove(makeState({ columns: lone }))).toBe(true)
  })

  it('una partida ganada no cuenta como trabada', () => {
    const state = makeState({ completed: Array(8).fill('spades') })
    expect(isStuck(state)).toBe(false)
  })

  it('una partida nueva nunca arranca trabada', () => {
    for (const seed of [1, 2, 3, 4, 5]) expect(isStuck(newGame('hard', seed))).toBe(false)
  })
})

describe('reiniciar el mismo reparto', () => {
  it('vuelve a la mesa del principio, con la misma semilla', () => {
    const started = deal(newGame('medium', 77))
    expect(hasStarted(started)).toBe(true)

    const again = restartGame(started)
    const original = newGame('medium', 77)
    expect(again.columns).toEqual(original.columns)
    expect(again.stock).toEqual(original.stock)
    expect(again.moves).toBe(0)
    expect(again.history).toEqual([])
    expect(hasStarted(again)).toBe(false)
  })

  it('cada reinicio de una partida empezada es un intento nuevo', () => {
    const second = restartGame(deal(newGame('easy', 5)))
    expect(second.attempt).toBe(1)
    expect(restartGame(deal(second)).attempt).toBe(2)
  })

  it('reiniciar sin haber jugado no suma intentos', () => {
    expect(restartGame(newGame('easy', 5)).attempt).toBe(0)
  })
})

describe('partida en curso', () => {
  it('solo una partida empezada y sin ganar está en curso (abandonarla pide confirmación)', () => {
    expect(isInProgress(null)).toBe(false)
    expect(isInProgress(newGame('easy', 3))).toBe(false)
    expect(isInProgress(deal(newGame('easy', 3)))).toBe(true)
    expect(isInProgress(makeState({ moves: 80, completed: Array(8).fill('spades') }))).toBe(false)
  })
})
