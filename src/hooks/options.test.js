import { describe, expect, it } from 'vitest'
import { DEFAULT_OPTIONS, readOptions } from './options.js'

describe('opciones', () => {
  it('sin nada guardado, usa los valores por defecto', () => {
    expect(readOptions(null)).toEqual(DEFAULT_OPTIONS)
    expect(readOptions('basura')).toEqual(DEFAULT_OPTIONS)
  })

  it('respeta lo guardado si es válido', () => {
    const saved = { volume: 25, animations: 'sin', showTime: false, showScore: false, stockSide: 'left', fourColor: true }
    expect(readOptions(saved)).toEqual(saved)
  })

  it('cada valor dañado vuelve al suyo por defecto, sin tocar los demás', () => {
    const options = readOptions({ volume: 'fuerte', animations: 'lentas', showTime: 0, stockSide: 'arriba', fourColor: true })
    expect(options).toEqual({ ...DEFAULT_OPTIONS, fourColor: true })
  })

  it('el volumen queda entre 0 y 100, redondeado', () => {
    expect(readOptions({ volume: 140 }).volume).toBe(100)
    expect(readOptions({ volume: -3 }).volume).toBe(0)
    expect(readOptions({ volume: 33.6 }).volume).toBe(34)
  })
})
