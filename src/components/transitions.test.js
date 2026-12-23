import { describe, expect, it } from 'vitest'
import { deal, moveCards, newGame, restartGame, undo } from '../game/game.js'
import { c, makeState, run, stockOf } from '../game/testUtils.js'
import { describeTransition } from './transitions.js'

describe('describeTransition', () => {
  it('sin cambios no anima nada', () => {
    const game = newGame('easy', 1)
    expect(describeTransition(game, game).type).toBe('none')
    expect(describeTransition(game, null).type).toBe('none')
  })

  it('una partida nueva reparte las 54 cartas fila por fila', () => {
    const game = newGame('easy', 1)
    const t = describeTransition(null, game)
    expect(t.type).toBe('new')
    expect(t.dealt).toHaveLength(54)
    expect(t.dealt.slice(0, 10)).toEqual(game.columns.map((column) => column[0].id))
    expect(describeTransition(newGame('easy', 2), game).type).toBe('new')
  })

  it('reiniciar el mismo reparto vuelve a repartir las 54 cartas', () => {
    const played = deal(newGame('easy', 1))
    const t = describeTransition(played, restartGame(played))
    expect(t.type).toBe('new')
    expect(t.dealt).toHaveLength(54)
  })

  it('al cambiar a una partida ya empezada no reparte de nuevo', () => {
    const started = makeState({ columns: [[c(5)], [c(6)]], seed: 9 })
    const moved = moveCards(started, 0, 0, 1)
    expect(describeTransition(newGame('easy', 1), moved).type).toBe('none')
  })

  it('un movimiento informa la carta que se dio vuelta', () => {
    const hidden = c(9, 'hearts', false)
    const state = makeState({ columns: [[hidden, c(5)], [c(6)]] })
    const t = describeTransition(state, moveCards(state, 0, 1, 1))
    expect(t.type).toBe('move')
    expect(t.flipped).toEqual([hidden.id])
    expect(t.leaving).toEqual([])
    expect(t.won).toBe(false)
  })

  it('un reparto informa las 10 cartas en orden de columna', () => {
    const columns = Array.from({ length: 10 }, () => [c(13, 'hearts')])
    const state = makeState({ columns, stock: stockOf(20) })
    const next = deal(state)
    const t = describeTransition(state, next)
    expect(t.type).toBe('deal')
    expect(t.dealt).toEqual(next.columns.map((column) => column.at(-1).id))
  })

  it('deshacer no anima nada', () => {
    const hidden = c(9, 'hearts', false)
    const state = makeState({ columns: [[hidden, c(5)], [c(6)]] })
    const moved = moveCards(state, 0, 1, 1)
    expect(describeTransition(moved, undo(moved))).toMatchObject({ type: 'undo', flipped: [], leaving: [] })
  })

  it('una escalera completada sale de la columna de su rey, de rey a as', () => {
    const state = makeState({ columns: [[c(2, 'hearts', false), ...run(13, 2)], [c(1)]] })
    const next = moveCards(state, 1, 0, 0)
    const t = describeTransition(state, next)
    expect(t.leaving).toHaveLength(1)
    const [leaving] = t.leaving
    expect(leaving.col).toBe(0)
    expect(leaving.slot).toBe(0)
    expect(leaving.cards.map((card) => card.rank)).toEqual([13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1])
    expect(leaving.cards.every((card) => card.faceUp)).toBe(true)
    expect(t.flipped).toEqual([state.columns[0][0].id])
  })

  it('un reparto puede completar varias escaleras, cada una en su columna', () => {
    const columns = Array.from({ length: 10 }, (_, i) => (i === 2 || i === 7 ? run(13, 2) : [c(13, 'hearts')]))
    const stock = Array.from({ length: 10 }, () => c(1, 'spades', false))
    const state = makeState({ columns, stock, completed: ['spades'] })
    const t = describeTransition(state, deal(state))
    expect(t.leaving.map((l) => [l.col, l.slot, l.cards.length])).toEqual([
      [2, 1, 13],
      [7, 2, 13],
    ])
    // Los ases que se fueron con las escaleras no llegan a la mesa.
    expect(t.dealt).toHaveLength(8)
  })

  it('avisa cuando se gana', () => {
    const state = makeState({
      columns: [run(13, 2), [c(1)]],
      completed: Array(7).fill('spades'),
    })
    expect(describeTransition(state, moveCards(state, 1, 0, 0)).won).toBe(true)
  })
})
