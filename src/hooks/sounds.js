// Recetas de los sonidos: cartas y madera. Solo datos: el motor que las toca
// está en src/hooks/useSound.js.
//
// Cada sonido es una lista de notas cortas:
//   { wave, freq, to?, at?, dur, gain, q? }
// - wave: 'sine' | 'triangle' | 'noise'
// - freq: frecuencia en Hz (en 'noise', el centro del filtro). to: la final, si sube o baja.
// - at: cuándo empieza, en ms desde el comienzo del sonido. dur: cuánto dura, en ms.
// - gain: volumen de la nota, de 0 a 1 (antes del volumen general).
// - q: en 'noise', qué tan angosto es el filtro (más alto, más "tono" de madera).
//
// Las cartas son ruido filtrado: un roce corto y agudo. La madera es un golpe
// grave que baja de tono, con un poco de ruido resonante encima. Para no
// cansar, los sonidos de cada jugada duran menos de una décima de segundo;
// solo la escalera y la victoria se lucen un poco, con campanitas suaves.

export const SOUND_NAMES = ['pick', 'drop', 'invalid', 'deal', 'run', 'win']

// El ruido general pasa por un filtro que le saca lo áspero.
export const LOWPASS = 7000

/** Una carta que roza: ruido agudo y cortito. */
const flick = (at, gain = 0.24, freq = 3400) => ({ wave: 'noise', freq, at, dur: 26, gain })

/** Golpe de madera: grave que cae, con el "toc" resonante de la mesa. */
const knock = (at, gain = 0.3, freq = 150) => [
  { wave: 'sine', freq, to: freq * 0.62, at, dur: 70, gain },
  { wave: 'noise', freq: freq * 6, at, dur: 40, gain: gain * 0.7, q: 6 },
]

const chime = (freqs, { at = 0, step, dur, gain }) =>
  freqs.flatMap((freq, i) => [
    { wave: 'sine', freq, at: at + i * step, dur, gain },
    // Un armónico suave le da brillo de campanita.
    { wave: 'sine', freq: freq * 2, at: at + i * step, dur: dur * 0.6, gain: gain * 0.25 },
  ])

export const SOUNDS = {
  // Levantar: la carta se despega del paño.
  pick: [flick(0, 0.2, 4200), flick(18, 0.1, 2600)],
  // Apoyar: la carta cae sobre la pila, con un toque de mesa.
  drop: [flick(0, 0.26, 2400), ...knock(4, 0.22, 170)],
  // Movimiento inválido: dos golpecitos de madera, el segundo más grave.
  invalid: [...knock(0, 0.28, 140), ...knock(110, 0.24, 110)],
  // Repartir: diez cartas que salen del mazo una tras otra.
  deal: Array.from({ length: 10 }, (_, i) => flick(i * 22, 0.16 + (i % 2) * 0.04, 3000 + (i % 3) * 400)),
  // Escalera completa: las cartas se juntan y suena una campanita.
  run: [
    ...Array.from({ length: 6 }, (_, i) => flick(i * 16, 0.14, 3600)),
    ...chime([784, 1175], { at: 90, step: 70, dur: 220, gain: 0.12 }),
  ],
  // Victoria: un arpegio de campanitas que se apaga despacio, sobre un grave de madera.
  win: [
    ...knock(0, 0.26, 110),
    ...chime([523, 659, 784, 988, 1047], { at: 40, step: 120, dur: 560, gain: 0.11 }),
  ],
}

/** Cuánto dura un sonido, en ms. */
export function soundLength(sound) {
  return Math.max(...sound.map((note) => (note.at ?? 0) + note.dur))
}
