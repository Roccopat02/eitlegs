import { describe, expect, it } from 'vitest'
import { c } from '../game/testUtils.js'
import { boardMetrics, columnLayout, tableWidth } from './layout.js'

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

  it('en un celular acostado las cartas usan todo el ancho y no se estiran', () => {
    const landscape = boardMetrics(824, 340)
    expect(tableWidth(landscape)).toBeGreaterThan(824 * 0.95)
    expect(landscape.cardH / landscape.cardW).toBeCloseTo(1.4, 1)
  })

  it('en un celular vertical, con alto de sobra, las cartas se separan más', () => {
    const tall = boardMetrics(378, 660)
    expect(tall.upGaps.stack).toBeGreaterThan(tall.cardW * 1.5)
    // Una columna común (5 boca abajo y 8 boca arriba) entra entera, con el palo debajo del valor.
    const down = Array.from({ length: 5 }, () => c(3, 'spades', false))
    const common = [...down, ...Array.from({ length: 8 }, (_, i) => c(13 - i))]
    const { offsets, labels } = columnLayout(common, tall, 660)
    expect(labels).toBe('stack')
    expect(offsets.at(-1) + tall.cardH).toBeLessThanOrEqual(660)
    // Una más larga también entra: pasa a valor y palo en una fila.
    const long = [...down, ...Array.from({ length: 13 }, (_, i) => c(13 - i))]
    const longLayout = columnLayout(long, tall, 660)
    expect(longLayout.offsets.at(-1) + tall.cardH).toBeLessThanOrEqual(660)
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

describe('pantallas grandes', () => {
  // Tablero de un monitor 2K (2560 × 1440), sin la barra y la franja.
  const big = boardMetrics(2548, 1250)

  it('las cartas crecen para aprovechar el ancho y el alto', () => {
    expect(big.compact).toBe(false)
    expect(big.cardW).toBeGreaterThan(200)
    expect(tableWidth(big)).toBeLessThanOrEqual(2548)
    expect(tableWidth(big)).toBeGreaterThan(2548 * 0.85)
  })

  it('una columna común entra sin juntarse', () => {
    const column = [...Array.from({ length: 5 }, () => c(3, 'spades', false)), ...Array.from({ length: 8 }, (_, i) => c(13 - i))]
    const { offsets } = columnLayout(column, big, 1250)
    expect(offsets.at(-1) - offsets.at(-2)).toBe(big.upGaps.row)
  })

  it('una columna larga se junta y no se sale', () => {
    const column = Array.from({ length: 30 }, (_, i) => c(13 - (i % 13)))
    const { offsets } = columnLayout(column, big, 1250)
    expect(offsets.at(-1) + big.cardH).toBeLessThanOrEqual(1250)
  })

  it('el ancho de la mesa es el de las 10 columnas con sus separaciones', () => {
    expect(tableWidth({ cardW: 100, gap: 10 })).toBe(1090)
  })
})

describe('celular vertical: la separación baja de a poco', () => {
  // Tableros medidos en el navegador: 360 × 640 y 390 × 844, sin la barra ni las franjas.
  const boards = [
    ['360 × 640', 348, 457],
    ['390 × 844', 378, 661],
  ]
  // Columnas de 5 a 25 cartas: 4 o 5 boca abajo y el resto boca arriba.
  const columnOf = (total, down) => [
    ...Array.from({ length: down }, () => c(3, 'spades', false)),
    ...Array.from({ length: total - down }, (_, i) => c(13 - (i % 13))),
  ]
  const sizes = Array.from({ length: 21 }, (_, i) => i + 5)

  for (const [name, width, height] of boards) {
    const m = boardMetrics(width, height)

    for (const down of [4, 5]) {
      const layouts = sizes.map((total) => ({ total, ...columnLayout(columnOf(total, down), m, height) }))

      it(`${name}, ${down} boca abajo: ninguna columna se sale`, () => {
        for (const { offsets } of layouts) expect(offsets.at(-1) + m.cardH).toBeLessThanOrEqual(height)
      })

      it(`${name}, ${down} boca abajo: usa todo el alto, salvo que ya estén lo más separadas posible`, () => {
        for (const { offsets, gap } of layouts) {
          const bottom = offsets.at(-1) + m.cardH
          if (gap < m.upGaps.stack) expect(bottom).toBeGreaterThan(height - 20)
        }
      })

      it(`${name}, ${down} boca abajo: con cada carta de más, la separación baja de a poco`, () => {
        for (let i = 1; i < layouts.length; i++) {
          const [before, after] = [layouts[i - 1], layouts[i]]
          expect(after.gap).toBeLessThanOrEqual(before.gap)
          // Nunca un salto brusco: con una carta más, cada una asoma como mucho un 15 % menos.
          expect(after.gap).toBeGreaterThanOrEqual(Math.floor(before.gap * 0.85) - 1)
        }
      })

      it(`${name}, ${down} boca abajo: valor y palo en una fila solo cuando uno arriba del otro no entra`, () => {
        for (const { total, labels } of layouts) {
          const ups = total - down - 1
          const fitsStacked = down * m.downGap + ups * m.upGaps.stackMin <= height - m.cardH
          expect(labels).toBe(fitsStacked ? 'stack' : 'row')
        }
      })
    }

    it(`${name}: 4 boca abajo y 9 boca arriba sigue con el palo debajo del valor`, () => {
      const { labels, gap } = columnLayout(columnOf(13, 4), m, height)
      expect(labels).toBe('stack')
      expect(gap).toBeGreaterThanOrEqual(m.upGaps.stackMin)
    })
  }
})
