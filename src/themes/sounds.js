// Recetas de sonido de cada estilo. Solo datos: el motor que las toca está en
// src/hooks/useSound.js.
//
// Cada sonido es una lista de notas cortas:
//   { wave, freq, to?, at?, dur, gain }
// - wave: 'sine' | 'triangle' | 'square' | 'sawtooth' | 'noise'
// - freq: frecuencia en Hz (en 'noise', el centro del filtro). to: la final, si sube o baja.
// - at: cuándo empieza, en ms desde el comienzo del sonido. dur: cuánto dura, en ms.
// - gain: volumen de la nota, de 0 a 1 (antes del volumen general).
// Además, cada estilo tiene un filtro (lowpass, en Hz) que redondea las ondas ásperas.
//
// Para no cansar en partidas largas: los sonidos de cada jugada duran menos de
// una décima de segundo y son bajitos; solo la escalera y la victoria se lucen un poco.

export const SOUND_NAMES = ['pick', 'drop', 'invalid', 'deal', 'run', 'win']

const notes = (freqs, { wave, step, dur, gain, at = 0 }) =>
  freqs.map((freq, i) => ({ wave, freq, at: at + i * step, dur, gain }))

export const SOUNDS = {
  // Consola de 8 bits: ondas cuadradas y triangulares, arpegios rápidos.
  pixel: {
    lowpass: 3200,
    pick: [{ wave: 'square', freq: 620, to: 820, dur: 45, gain: 0.1 }],
    drop: [{ wave: 'triangle', freq: 330, to: 220, dur: 60, gain: 0.35 }],
    invalid: notes([196, 165], { wave: 'square', step: 70, dur: 60, gain: 0.09 }),
    deal: notes([440, 494, 523, 587, 659], { wave: 'triangle', step: 32, dur: 40, gain: 0.22 }),
    run: notes([523, 659, 784, 1047], { wave: 'square', step: 60, dur: 80, gain: 0.08 }),
    win: [
      ...notes([523, 659, 784, 659, 784, 1047], { wave: 'square', step: 110, dur: 100, gain: 0.08 }),
      { wave: 'triangle', freq: 262, at: 0, dur: 650, gain: 0.25 },
    ],
  },

  // Escritorio: roce de cartas (ruido filtrado) y campanitas suaves.
  escritorio: {
    lowpass: 6000,
    pick: [{ wave: 'noise', freq: 2600, dur: 35, gain: 0.25 }],
    drop: [
      { wave: 'noise', freq: 1400, dur: 40, gain: 0.3 },
      { wave: 'sine', freq: 190, to: 150, dur: 55, gain: 0.25 },
    ],
    invalid: [{ wave: 'sine', freq: 300, to: 210, dur: 140, gain: 0.25 }],
    deal: Array.from({ length: 6 }, (_, i) => ({ wave: 'noise', freq: 3000, at: i * 35, dur: 28, gain: 0.22 })),
    run: [
      { wave: 'sine', freq: 880, dur: 320, gain: 0.16 },
      { wave: 'sine', freq: 1320, at: 70, dur: 300, gain: 0.1 },
    ],
    win: [
      ...notes([392, 523, 659, 784], { wave: 'sine', step: 120, dur: 420, gain: 0.14 }),
      { wave: 'sine', freq: 1047, at: 480, dur: 600, gain: 0.08 },
    ],
  },

  // Terminal: pitidos de parlante de PC, secos y agudos, con poco volumen.
  terminal: {
    lowpass: 2600,
    pick: [{ wave: 'square', freq: 1200, dur: 18, gain: 0.05 }],
    drop: [{ wave: 'square', freq: 760, dur: 24, gain: 0.07 }],
    invalid: [{ wave: 'square', freq: 120, dur: 150, gain: 0.08 }],
    deal: notes([1000, 1000, 1000, 1000], { wave: 'square', step: 32, dur: 14, gain: 0.05 }),
    run: notes([600, 900, 1200], { wave: 'square', step: 55, dur: 45, gain: 0.06 }),
    win: notes([400, 600, 800, 1000, 1200, 1600], { wave: 'square', step: 90, dur: 60, gain: 0.06 }),
  },

  // Arcade: barridos de frecuencia con diente de sierra.
  arcade: {
    lowpass: 3600,
    pick: [{ wave: 'sawtooth', freq: 300, to: 560, dur: 50, gain: 0.07 }],
    drop: [{ wave: 'square', freq: 480, to: 240, dur: 60, gain: 0.08 }],
    invalid: [{ wave: 'sawtooth', freq: 130, to: 80, dur: 150, gain: 0.08 }],
    deal: [{ wave: 'square', freq: 220, to: 1100, dur: 160, gain: 0.05 }],
    run: [
      { wave: 'sawtooth', freq: 400, to: 1600, dur: 220, gain: 0.05 },
      ...notes([784, 1047], { wave: 'square', at: 200, step: 70, dur: 70, gain: 0.06 }),
    ],
    win: [
      ...notes([523, 659, 784, 1047, 784, 1047, 1319], { wave: 'square', step: 85, dur: 80, gain: 0.06 }),
      { wave: 'sawtooth', freq: 131, to: 262, at: 0, dur: 700, gain: 0.05 },
    ],
  },
}

/** Cuánto dura un sonido, en ms. */
export function soundLength(sound) {
  return Math.max(...sound.map((note) => (note.at ?? 0) + note.dur))
}
