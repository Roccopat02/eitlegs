import { describe, expect, it } from 'vitest'
import { canDrop, canPickUp, completedRunSuit, removeCompletedRuns } from './rules.js'
import { c, run } from './testUtils.js'

describe('canPickUp', () => {
  it('permite levantar la carta de arriba sola', () => {
    const column = [c(9, 'spades', false), c(4, 'hearts')]
    expect(canPickUp(column, 1)).toBe(true)
  })

  it('permite levantar una escalera descendente del mismo palo hasta el final', () => {
    const column = [c(2, 'clubs', false), ...run(8, 5, 'hearts')]
    expect(canPickUp(column, 1)).toBe(true)
    expect(canPickUp(column, 3)).toBe(true)
  })

  it('no permite levantar cartas boca abajo', () => {
    const column = [c(6, 'spades', false), c(5, 'spades')]
    expect(canPickUp(column, 0)).toBe(false)
  })

  it('no permite levantar un grupo con palos mezclados', () => {
    const column = [c(8, 'spades'), c(7, 'hearts')]
    expect(canPickUp(column, 0)).toBe(false)
    expect(canPickUp(column, 1)).toBe(true)
  })

  it('no permite levantar un grupo que no es consecutivo', () => {
    expect(canPickUp([c(8), c(6)], 0)).toBe(false)
    expect(canPickUp([c(6), c(7)], 0)).toBe(false)
  })

  it('rechaza índices fuera de la columna', () => {
    const column = [c(3)]
    expect(canPickUp(column, -1)).toBe(false)
    expect(canPickUp(column, 1)).toBe(false)
    expect(canPickUp([], 0)).toBe(false)
  })
})

describe('canDrop', () => {
  it('acepta una carta de valor inmediatamente inferior, de cualquier palo', () => {
    expect(canDrop([c(6, 'hearts')], [c(7, 'spades')])).toBe(true)
    expect(canDrop([c(6, 'clubs')], [c(7, 'diamonds')])).toBe(true)
  })

  it('rechaza valores que no son el inmediato inferior', () => {
    expect(canDrop([c(5)], [c(7)])).toBe(false)
    expect(canDrop([c(8)], [c(7)])).toBe(false)
    expect(canDrop([c(7)], [c(7)])).toBe(false)
  })

  it('no acepta nada sobre un as', () => {
    for (let rank = 1; rank <= 13; rank++) {
      expect(canDrop([c(rank)], [c(1)])).toBe(false)
    }
  })

  it('en una columna vacía entra cualquier carta o grupo', () => {
    expect(canDrop([c(3)], [])).toBe(true)
    expect(canDrop(run(13, 9), [])).toBe(true)
  })

  it('compara con la primera carta del grupo', () => {
    expect(canDrop(run(9, 6, 'hearts'), [c(10, 'clubs')])).toBe(true)
    expect(canDrop(run(9, 6, 'hearts'), [c(7, 'clubs')])).toBe(false)
  })
})

describe('escaleras completas', () => {
  it('detecta una escalera de rey a as del mismo palo al final', () => {
    expect(completedRunSuit([c(4, 'clubs', false), ...run(13, 1, 'hearts')])).toBe('hearts')
  })

  it('no cuenta escaleras incompletas o con palos mezclados', () => {
    expect(completedRunSuit(run(12, 1))).toBe(null)
    const mixed = [...run(13, 7, 'spades'), ...run(6, 1, 'hearts')]
    expect(completedRunSuit(mixed)).toBe(null)
  })

  it('la retira y da vuelta la carta que queda descubierta', () => {
    const hidden = c(4, 'clubs', false)
    const { column, removed } = removeCompletedRuns([hidden, ...run(13, 1, 'spades')])
    expect(removed).toEqual(['spades'])
    expect(column).toHaveLength(1)
    expect(column[0]).toMatchObject({ id: hidden.id, faceUp: true })
  })

  it('no toca una columna sin escalera completa', () => {
    const original = run(10, 3)
    const { column, removed } = removeCompletedRuns(original)
    expect(removed).toEqual([])
    expect(column).toBe(original)
  })
})
