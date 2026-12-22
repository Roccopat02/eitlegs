import { describe, expect, it } from 'vitest'
import { SOUNDS, SOUND_NAMES, soundLength } from './sounds.js'
import { THEMES } from './themes.js'

// Duración máxima de cada sonido, en ms: los de cada jugada, muy cortos.
const MAX_MS = { pick: 100, drop: 100, invalid: 200, deal: 250, run: 400, win: 1200 }
const WAVES = ['sine', 'triangle', 'square', 'sawtooth', 'noise']

describe.each(THEMES.map((theme) => theme.id))('sonidos de %s', (id) => {
  const theme = SOUNDS[id]

  it('tiene los seis sonidos y un filtro', () => {
    expect(theme).toBeDefined()
    expect(theme.lowpass).toBeGreaterThan(0)
    for (const name of SOUND_NAMES) expect(theme[name].length).toBeGreaterThan(0)
  })

  it.each(SOUND_NAMES)('%s es corto y suave', (name) => {
    const sound = theme[name]
    expect(soundLength(sound)).toBeLessThanOrEqual(MAX_MS[name])
    for (const note of sound) {
      expect(WAVES).toContain(note.wave)
      expect(note.freq).toBeGreaterThan(0)
      expect(note.dur).toBeGreaterThan(0)
      expect(note.gain).toBeGreaterThan(0)
      expect(note.gain).toBeLessThanOrEqual(0.4)
    }
  })
})
