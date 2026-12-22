import { describe, expect, it } from 'vitest'
import { c } from '../game/testUtils.js'
import { boardMetrics, columnOffsets } from './layout.js'

describe('tamaño de las cartas', () => {
  it('las 10 columnas entran a lo ancho, incluso en 360 px', () => {
    for (const width of [344, 360, 768, 1920]) {
      const { cardW, gap } = boardMetrics(width, 600)
      expect(cardW * 10 + gap * 9).toBeLessThanOrEqual(width)
    }
  })
})

describe('posición de las cartas en una columna', () => {
  it('las boca abajo asoman menos que las boca arriba', () => {
    const offsets = columnOffsets([c(9, 'spades', false), c(8), c(7), c(6)], 100, 10000)
    expect(offsets[1] - offsets[0]).toBeLessThan(offsets[2] - offsets[1])
  })

  it('una columna larga se junta para entrar en el alto disponible', () => {
    const column = Array.from({ length: 30 }, (_, i) => c(13 - (i % 13)))
    const offsets = columnOffsets(column, 100, 600)
    expect(offsets.at(-1) + 100).toBeCloseTo(600)
  })

  it('una columna corta no se toca', () => {
    const offsets = columnOffsets([c(5), c(4)], 100, 600)
    expect(offsets[0]).toBe(0)
    expect(offsets[1]).toBeCloseTo(27)
  })
})
