// Sonidos generados con Web Audio, sin archivos.
//
// Los navegadores (sobre todo en celulares) no dejan sonar nada hasta que la
// persona toca la pantalla o una tecla. Por eso el AudioContext se crea, o se
// despierta, en el primer gesto, y sigue escuchando gestos por si el sistema
// lo vuelve a frenar (una llamada en iOS, por ejemplo). Mientras el audio no
// está andando, los sonidos se descartan en vez de acumularse: un pitido que
// llega tarde confunde más que uno que no suena.

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { LOWPASS, SOUNDS } from './sounds.js'
import { loadMuted, saveMuted } from './storage.js'

const MAX_GAIN = 0.7 // volumen 100 en las opciones
const MIN_GAP_MS = 40 // el mismo sonido no se repite más seguido que esto
const ATTACK_S = 0.004
const SILENT = 0.0001 // las rampas exponenciales no pueden llegar a 0
const GESTURES = ['pointerdown', 'pointerup', 'touchend', 'keydown', 'click']

// ---------- Motor (uno solo para toda la página) ----------

const engine = { ctx: null, master: null, filter: null, noise: null, resumingUntil: 0, gain: MAX_GAIN * 0.7 }

function createEngine() {
  const AudioContextClass = globalThis.AudioContext ?? globalThis.webkitAudioContext
  if (!AudioContextClass) return false
  try {
    const ctx = new AudioContextClass()
    const master = ctx.createGain()
    master.gain.value = engine.gain
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = LOWPASS
    filter.connect(master)
    master.connect(ctx.destination)
    Object.assign(engine, { ctx, master, filter })
    return true
  } catch {
    return false
  }
}

/** Crea o despierta el audio. Solo tiene efecto dentro de un gesto. */
function unlock() {
  if (!engine.ctx && !createEngine()) return
  const { ctx } = engine
  if (ctx.state === 'running') return
  // ¿Este evento cuenta como gesto? (Un pointerdown con el dedo, por ejemplo, no cuenta.)
  if (navigator.userActivation?.isActive ?? true) {
    engine.resumingUntil = performance.now() + 300
  }
  ctx.resume().catch(() => {})
  // Safari en iOS habilita el audio recién cuando algo suena dentro del gesto.
  try {
    const source = ctx.createBufferSource()
    source.buffer = ctx.createBuffer(1, 1, ctx.sampleRate)
    source.connect(ctx.destination)
    source.start()
  } catch {
    // Sin audio: el juego sigue igual.
  }
}

function audioReady() {
  const { ctx } = engine
  if (!ctx) return false
  if (ctx.state === 'running') return true
  // Recién despertado dentro de un gesto: arranca enseguida, se puede programar.
  return ctx.state === 'suspended' && performance.now() < engine.resumingUntil
}

function noiseBuffer(ctx) {
  if (!engine.noise) {
    const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate / 2), ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    engine.noise = buffer
  }
  return engine.noise
}

function playNote(note, start, pitch) {
  const { ctx, filter } = engine
  const t0 = start + (note.at ?? 0) / 1000
  const t1 = t0 + note.dur / 1000

  // Envolvente: sube rápido y se apaga sola, así no hay chasquidos.
  const env = ctx.createGain()
  env.gain.setValueAtTime(SILENT, t0)
  env.gain.linearRampToValueAtTime(note.gain, t0 + Math.min(ATTACK_S, note.dur / 4000))
  env.gain.exponentialRampToValueAtTime(SILENT, t1)
  env.connect(filter)

  let source
  if (note.wave === 'noise') {
    source = ctx.createBufferSource()
    source.buffer = noiseBuffer(ctx)
    const band = ctx.createBiquadFilter()
    band.type = 'bandpass'
    band.frequency.value = note.freq * pitch
    band.Q.value = note.q ?? 1.2
    source.connect(band)
    band.connect(env)
    source.start(t0, Math.random() * 0.4)
  } else {
    source = ctx.createOscillator()
    source.type = note.wave
    source.frequency.setValueAtTime(note.freq * pitch, t0)
    if (note.to) source.frequency.exponentialRampToValueAtTime(note.to * pitch, t1)
    source.connect(env)
    source.start(t0)
  }
  source.stop(t1 + 0.02)
  source.onended = () => env.disconnect()
}

function playSound(name, delayMs) {
  if (!audioReady()) return
  const sound = SOUNDS[name]
  if (!sound) return
  const { ctx } = engine
  const start = ctx.currentTime + delayMs / 1000
  // Los sonidos de cada jugada varían apenas de tono para no sonar siempre iguales.
  const pitch = name === 'win' || name === 'run' ? 1 : 1 + (Math.random() - 0.5) * 0.05
  try {
    for (const note of sound) playNote(note, start, pitch)
  } catch {
    // Un navegador con Web Audio a medias: mejor callar que romper el juego.
  }
}

// ---------- Hook ----------

/** Cambia el volumen general (0 a 100) sin cortar lo que está sonando. */
function setVolume(volume) {
  engine.gain = MAX_GAIN * (volume / 100)
  const { ctx, master } = engine
  if (ctx && master) master.gain.setTargetAtTime(engine.gain, ctx.currentTime, 0.03)
}

/**
 * volume: de 0 a 100 (opciones). Devuelve { muted, toggleMuted, play }.
 * play(name, delayMs?) toca uno de los sonidos de src/hooks/sounds.js. Es
 * siempre la misma función, así se puede pasar a componentes con memo sin que
 * se redibujen.
 */
export function useSound(volume = 70) {
  const [muted, setMuted] = useState(() => loadMuted())

  useEffect(() => {
    setVolume(volume)
  }, [volume])
  const current = useRef({ muted, last: {} })
  useLayoutEffect(() => {
    current.current.muted = muted
  })

  useEffect(() => {
    saveMuted(muted)
  }, [muted])

  useEffect(() => {
    const onGesture = () => {
      if (!current.current.muted) unlock()
    }
    // En captura: corre antes que cualquier otro manejador del mismo gesto,
    // así el sonido de ese mismo toque ya puede sonar.
    for (const type of GESTURES) window.addEventListener(type, onGesture, { capture: true, passive: true })
    return () => {
      for (const type of GESTURES) window.removeEventListener(type, onGesture, { capture: true })
    }
  }, [])

  const play = useCallback((name, delayMs = 0) => {
    const state = current.current
    if (state.muted) return
    const now = performance.now()
    if (now - (state.last[name] ?? -Infinity) < MIN_GAP_MS) return
    state.last[name] = now
    playSound(name, delayMs)
  }, [])

  // Se llama desde el clic del botón, que es un gesto: al reactivar el sonido
  // se despierta el audio ahí mismo.
  const toggleMuted = useCallback(() => {
    const next = !current.current.muted
    current.current.muted = next
    setMuted(next)
    if (!next) unlock()
  }, [])

  return { muted, toggleMuted, play }
}
