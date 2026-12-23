// Arrastrar y soltar con Pointer Events (mouse, dedo o lápiz con el mismo código).
//
// El gesto arranca en pointerdown sobre el tablero. Si el puntero se mueve más
// de THRESHOLD px es un arrastre; si se suelta antes, es un toque.
// Durante el arrastre la posición se escribe directo en el estilo del grupo
// arrastrado, sin pasar por el estado de React, para no redibujar el tablero
// en cada pixel.

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { finishAnimations, prefersReducedMotion } from '../components/motion.js'

const THRESHOLD = 6
const RETURN_MS = 160

/** Qué hay bajo un elemento: { col, index } (carta), { col, index: null } (columna) o null. */
export function hitTest(element) {
  const columnEl = element?.closest?.('[data-col]')
  if (!columnEl) return null
  const cardEl = element.closest('[data-index]')
  return {
    col: Number(columnEl.dataset.col),
    index: cardEl ? Number(cardEl.dataset.index) : null,
  }
}

/**
 * canDrag(target) → ¿se puede levantar esa carta?
 * onDragStart(target), onTap(target)
 * onDrop(target, toCol) → true si el movimiento se hizo
 * onHover(col): la columna que está debajo del grupo arrastrado (o null). Se
 *   llama solo cuando cambia, no en cada pixel.
 *
 * Devuelve { drag, overlayRef, onPointerDown }.
 * drag es { col, index } mientras hay un grupo en el aire (o volviendo a su lugar).
 */
export function useCardDrag({ canDrag, onDragStart, onTap, onDrop, onHover }) {
  const [drag, setDrag] = useState(null)
  const overlayRef = useRef(null)
  const gesture = useRef(null)
  // La animación del grupo que vuelve a su lugar, mientras dura.
  const returning = useRef(null)

  // Guardamos las funciones más recientes en una ref para que los listeners
  // de window, que se registran una sola vez, siempre llamen a la versión actual.
  const callbacks = useRef(null)
  useLayoutEffect(() => {
    callbacks.current = { canDrag, onDragStart, onTap, onDrop, onHover }
  })

  const place = (x, y) => {
    if (overlayRef.current) overlayRef.current.style.transform = `translate(${x}px, ${y}px)`
  }

  // useLayoutEffect es como useEffect pero corre antes de que el navegador
  // pinte: acá ubica el grupo arrastrado sin que se vea un cuadro fuera de lugar.
  useLayoutEffect(() => {
    const g = gesture.current
    if (drag && g) place(g.x, g.y)
  }, [drag])

  useEffect(() => {
    // Columna debajo del puntero; se avisa solo cuando cambia.
    let hovered = null
    const hover = (col) => {
      if (col === hovered) return
      hovered = col
      callbacks.current.onHover?.(col)
    }

    const finish = () => {
      gesture.current = null
      setDrag(null)
      returning.current = null
    }

    const returnToOrigin = (g) => {
      hover(null)
      const el = overlayRef.current
      if (!el || prefersReducedMotion()) return finish()
      const anim = el.animate(
        [
          { transform: `translate(${g.x}px, ${g.y}px)` },
          { transform: `translate(${g.originX}px, ${g.originY}px)` },
        ],
        { duration: RETURN_MS, easing: 'ease-out' },
      )
      returning.current = anim
      // Solo si sigue siendo la vuelta en curso (un toque nuevo pudo cortarla antes).
      const done = () => returning.current === anim && finish()
      anim.onfinish = done
      anim.oncancel = done
    }

    const onMove = (e) => {
      const g = gesture.current
      if (!g || e.pointerId !== g.pointerId || returning.current) return

      if (!g.moved && Math.hypot(e.clientX - g.startX, e.clientY - g.startY) > THRESHOLD) {
        g.moved = true
        if (g.rect && callbacks.current.canDrag(g.target)) {
          g.dragging = true
          g.offsetX = g.startX - g.rect.left
          g.offsetY = g.startY - g.rect.top
          g.originX = g.rect.left
          g.originY = g.rect.top
          callbacks.current.onDragStart(g.target)
          setDrag({ col: g.target.col, index: g.target.index })
        }
      }

      if (g.dragging) {
        e.preventDefault()
        g.x = e.clientX - g.offsetX
        g.y = e.clientY - g.offsetY
        place(g.x, g.y)
        hover(hitTest(document.elementFromPoint(e.clientX, e.clientY))?.col ?? null)
      }
    }

    const onUp = (e) => {
      const g = gesture.current
      if (!g || e.pointerId !== g.pointerId || returning.current) return

      if (g.dragging) {
        // El grupo arrastrado tiene pointer-events: none, así que esto
        // devuelve lo que está debajo.
        const under = hitTest(document.elementFromPoint(e.clientX, e.clientY))
        const moved = under !== null && callbacks.current.onDrop(g.target, under.col)
        hover(null)
        if (moved) finish()
        else returnToOrigin(g)
        return
      }

      gesture.current = null
      if (!g.moved) callbacks.current.onTap(g.target)
    }

    const onCancel = (e) => {
      const g = gesture.current
      if (!g || e.pointerId !== g.pointerId || returning.current) return
      if (g.dragging) returnToOrigin(g)
      else gesture.current = null
    }

    window.addEventListener('pointermove', onMove, { passive: false })
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onCancel)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onCancel)
    }
  }, [])

  // useCallback mantiene la misma función entre dibujos (como useMemo, pero para funciones).
  const onPointerDown = useCallback((e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    if (returning.current) {
      // Un grupo todavía vuelve a su lugar: se lo deja ahí ya, sin esperar.
      returning.current = null
      gesture.current = null
      setDrag(null)
    }
    if (gesture.current) return // ya hay un dedo en juego
    const target = hitTest(e.target)
    const cardEl = target && target.index !== null ? e.target.closest('[data-index]') : null
    // Si la carta se está animando (llegando del mazo, por ejemplo), se la deja
    // en su lugar antes de medirla, así el arrastre sale de donde corresponde.
    if (cardEl) finishAnimations(cardEl.closest('[data-col]'))
    gesture.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      target,
      rect: cardEl ? cardEl.getBoundingClientRect() : null,
      moved: false,
      dragging: false,
    }
  }, [])

  return { drag, overlayRef, onPointerDown }
}
