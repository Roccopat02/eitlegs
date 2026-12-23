import { describe, expect, it } from 'vitest'
import { LOWPASS, SOUNDS, SOUND_NAMES, soundLength } from './sounds.js'

// Duración máxima de cada sonido, en ms: los de cada jugada, muy cortos.
const MAX_MS = { pick: 100, drop: 100, invalid: 200, deal: 250, run: 400, win: 1200 }
const WAVES = ['sine', 'triangle', 'noise']

describe('sonidos de cartas y madera', () => {
  it('están los seis sonidos y el filtro general', () => {
    expect(LOWPASS).toBeGreaterThan(0)
    for (const name of SOUND_NAMES) expect(SOUNDS[name].length).toBeGreaterThan(0)
  })

  it.each(SOUND_NAMES)('%s es corto y suave', (name) => {
    const sound = SOUNDS[name]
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
