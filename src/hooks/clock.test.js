import { describe, expect, it } from 'vitest'
import { deal, newGame } from '../game/game.js'
import { c, makeState } from '../game/testUtils.js'
import { clockRunning } from './clock.js'

describe('reloj', () => {
  const playing = deal(newGame('easy', 4))

  it('corre en una partida empezada, sin ventanas abiertas', () => {
    expect(clockRunning(playing, { active: true, paused: false })).toBe(true)
  })

  it('se pausa con cualquier ventana abierta', () => {
    expect(clockRunning(playing, { active: true, paused: true })).toBe(false)
  })

  it('en una partida retomada espera a la primera acción', () => {
    expect(clockRunning(playing, { active: false, paused: false })).toBe(false)
  })

  it('no corre antes de empezar, después de ganar ni sin partida', () => {
    expect(clockRunning(newGame('easy', 4), { active: true, paused: false })).toBe(false)
    const won = makeState({ moves: 90, completed: Array(8).fill('spades') })
    expect(clockRunning(won, { active: true, paused: false })).toBe(false)
    expect(clockRunning(null, { active: true, paused: false })).toBe(false)
  })

  it('se para si no queda ningún movimiento ni reparto', () => {
    const columns = [[c(4, 'hearts', false), c(1)], [c(3)], [c(5)], [c(7)], [c(9)], [c(11)], [c(13)], [c(3, 'hearts')], [c(5, 'hearts')], [c(7, 'hearts')]]
    const stuck = makeState({ columns, moves: 40 })
    expect(clockRunning(stuck, { active: true, paused: false })).toBe(false)
  })
})
