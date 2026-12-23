import { DIFFICULTY_NAMES } from './difficulties.js'

/** Milisegundos a "m:ss" (o "h:mm:ss" si pasa la hora). */
export function formatTime(ms) {
  const total = Math.floor(ms / 1000)
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = String(total % 60).padStart(2, '0')
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`
}

/** Datos de una partida para retomar ({ difficulty, elapsedMs, score }): "Media · 3:12 · 487 puntos". */
export function resumeDetail(resume) {
  return `${DIFFICULTY_NAMES[resume.difficulty]} · ${formatTime(resume.elapsedMs)} · ${resume.score} puntos`
}
