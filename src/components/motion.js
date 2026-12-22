// Ayudas de animación compartidas.

export function prefersReducedMotion() {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
}

/** Temblor corto sobre unos elementos para marcar un movimiento inválido. */
export function shake(elements) {
  const reduced = prefersReducedMotion()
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
