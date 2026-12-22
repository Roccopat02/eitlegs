import { describe, expect, it } from 'vitest'
import { c } from '../game/testUtils.js'
import { boardMetrics, columnLayout } from './layout.js'

// Tablero de PC (cartas anchas) y de celular de 360 px de ancho.
const desktop = boardMetrics(1200, 800)
const phone = boardMetrics(348, 600)

describe('tamaño de las cartas', () => {
  it('las 10 columnas entran a lo ancho, incluso en 360 px', () => {
    for (const width of [344, 360, 768, 1920]) {
      const { cardW, gap } = boardMetrics(width, 600)
      expect(cardW * 10 + gap * 9).toBeLessThanOrEqual(width)
    }
  })

  it('en un celular vertical las cartas son más altas que en PC', () => {
    expect(phone.compact).toBe(true)
    expect(phone.cardH / phone.cardW).toBeGreaterThan(desktop.cardH / desktop.cardW)
  })

  it('en un celular acostado, con poco alto, no se estiran', () => {
    const landscape = boardMetrics(700, 220)
    expect(landscape.compact).toBe(true)
    expect(landscape.cardH / landscape.cardW).toBeCloseTo(1.4, 1)
  })
})

describe('posición de las cartas en una columna', () => {
  it('las boca abajo asoman menos que las boca arriba', () => {
    const { offsets } = columnLayout([c(9, 'spades', false), c(8), c(7), c(6)], desktop, 10000)
    expect(offsets[1] - offsets[0]).toBeLessThan(offsets[2] - offsets[1])
  })

  it('en celular, si hay lugar, el palo va debajo del valor', () => {
    const column = [c(9, 'spades', false), c(8), c(7), c(6)]
    const { offsets, labels } = columnLayout(column, phone, 600)
    expect(labels).toBe('stack')
    expect(offsets[2] - offsets[1]).toBe(phone.upGaps.stack)
  })

  it('en celular, una columna larga pasa a valor y palo en una fila', () => {
    const column = Array.from({ length: 20 }, (_, i) => c(13 - (i % 13)))
    const { labels } = columnLayout(column, phone, 600)
    expect(labels).toBe('row')
  })

  it('una columna muy larga se junta para entrar en el alto disponible', () => {
    const column = Array.from({ length: 40 }, (_, i) => c(13 - (i % 13)))
    const { offsets } = columnLayout(column, desktop, 600)
    expect(offsets.at(-1) + desktop.cardH).toBeLessThanOrEqual(600)
    expect(offsets.at(-1) + desktop.cardH).toBeGreaterThan(595)
  })

  it('las posiciones son píxeles enteros', () => {
    const column = Array.from({ length: 30 }, (_, i) => c(13 - (i % 13)))
    const { offsets } = columnLayout(column, phone, 517)
    for (const top of offsets) expect(Number.isInteger(top)).toBe(true)
  })

  it('una columna corta no se toca', () => {
    const { offsets } = columnLayout([c(5), c(4)], desktop, 800)
    expect(offsets).toEqual([0, desktop.upGaps.row])
  })
})
