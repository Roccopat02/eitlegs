// Ayudas de animación compartidas.

export function prefersReducedMotion() {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
}

/**
 * Cómo animar según la velocidad elegida en las opciones (1, 0.5 o 0) y el
 * sistema: 'none' (nada), 'reduced' (solo fundidos cortos, para quien pidió
 * menos movimiento) o 'full'.
 */
export function motionMode(speed = 1) {
  if (speed === 0) return 'none'
  return prefersReducedMotion() ? 'reduced' : 'full'
}

/**
 * Termina en el acto las animaciones de un elemento y de todo lo que tiene
 * adentro. Las animaciones son solo dibujo encima del estado real, así que
 * terminarlas deja cada carta exactamente donde la partida dice.
 */
export function finishAnimations(element) {
  for (const anim of element?.getAnimations?.({ subtree: true }) ?? []) {
    try {
      anim.finish()
    } catch {
      anim.cancel() // Una animación sin fin no se puede terminar: se corta.
    }
  }
}

/**
 * Temblor corto sobre unos elementos para marcar un movimiento inválido. Sin
 * animaciones queda un parpadeo: es un aviso, no un adorno.
 */
export function shake(elements, speed = 1) {
  const reduced = motionMode(speed) !== 'full'
  const frames = reduced
    ? [{ opacity: 1 }, { opacity: 0.55 }, { opacity: 1 }]
    : [
        { transform: 'translateX(0)' },
        { transform: 'translateX(-5px)' },
        { transform: 'translateX(5px)' },
        { transform: 'translateX(-3px)' },
        { transform: 'translateX(0)' },
      ]
  for (const el of elements) el.animate(frames, { duration: reduced ? 200 : 260 })
}
