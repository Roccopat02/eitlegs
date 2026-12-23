// Atajos de teclado. Función pura: recibe el evento de teclado y dice qué
// atajo es, así se puede probar sin navegador. App decide qué hacer con cada uno.

/** Los atajos, como se muestran en "Cómo jugar". */
export const SHORTCUTS = [
  { keys: ['Ctrl', 'Z'], action: 'Deshacer' },
  { keys: ['D'], action: 'Repartir' },
  { keys: ['N'], action: 'Nueva partida' },
  { keys: ['M'], action: 'Silenciar o activar el sonido' },
  { keys: ['F'], action: 'Pantalla completa' },
  { keys: ['Esc'], action: 'Cancelar la selección, cerrar la ventana o pausar' },
]

const LETTERS = { d: 'deal', n: 'new', m: 'mute', f: 'fullscreen' }

/**
 * Devuelve 'undo', 'deal', 'new', 'mute', 'fullscreen', 'escape' o null.
 * Las letras van solas (sin Ctrl, Alt ni Cmd), para no pisar los atajos del
 * navegador, y no se repiten si se deja la tecla apretada.
 */
export function shortcutFor(e) {
  if (e.key === 'Escape') return 'escape'
  const key = e.key?.toLowerCase()
  if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && key === 'z') return 'undo'
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return null
  return LETTERS[key] ?? null
}

/** Atajos que andan con una ventana abierta: los que no tocan la partida. */
export const ALWAYS_ACTIVE = new Set(['escape', 'mute', 'fullscreen'])

/** Si la tecla se escribe en un campo de texto o un control, no es un atajo. */
export function isTypingTarget(target) {
  const tag = target?.tagName
  if (tag === 'TEXTAREA' || target?.isContentEditable) return true
  return tag === 'INPUT' && !['checkbox', 'radio', 'button', 'range'].includes(target.type)
}

/**
 * Qué hace Esc, de lo más cercano a lo más general:
 * 1. Con una ventana abierta, la cierra ('close'). La pantalla de inicio no se cierra.
 * 2. Con el aviso de "no quedan jugadas", lo cierra para mirar la mesa ('dismiss-stuck').
 * 3. Con cartas elegidas, cancela la selección ('cancel-selection').
 * 4. Si no, pausa ('pause').
 * Devuelve null si no hace nada (inicio, ventana de victoria o sin partida).
 */
export function escapeAction({ top = null, stuckOpen = false, winOpen = false, hasSelection = false, hasGame = false }) {
  if (top === 'home') return null
  if (top) return 'close'
  if (stuckOpen) return 'dismiss-stuck'
  if (winOpen) return null
  if (hasSelection) return 'cancel-selection'
  return hasGame ? 'pause' : null
}
