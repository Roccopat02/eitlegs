// Animaciones del tablero: repartir, dar vuelta y retirar escaleras.
//
// Son solo dibujo. La partida ya cambió antes de que empiecen y las cartas ya
// están en su lugar final en el DOM: cada animación las hace venir desde otro
// lado con transform (Web Animations API, element.animate). Por eso:
// - No frenan nada: se puede arrastrar, tocar o repartir mientras corren.
// - Si llega otro cambio (una jugada, Deshacer, una partida nueva), un cambio
//   de estilo o de tamaño, las que estaban corriendo se terminan en el acto y
//   cada carta queda donde la partida dice.
//
// Las escaleras retiradas ya no están en la partida: el tablero las dibuja
// aparte ("leaving") mientras vuelan a la franja inferior, y después las saca.

import { useLayoutEffect, useRef, useState } from 'react'
import { finishAnimations, prefersReducedMotion } from '../components/motion.js'

const DEFAULT_EASE = 'cubic-bezier(0.2, 0.7, 0.3, 1)'
const FLY_MS = 220
const DEAL_STEP_MS = 30 // entre carta y carta de un reparto
const NEW_GAME_STEP_MS = 9 // al empezar son 54: más rápido, para que no se haga largo
const FLIP_MS = 180
const LEAVE_MS = 300
const LEAVE_STEP_MS = 22

/**
 * change: lo que devuelve useGameChanges.
 * ready: si las cartas ya están dibujadas (el tablero se midió).
 * resetKey: cuando cambia (estilo, tamaño), se terminan todas las animaciones.
 * Devuelve las escaleras que todavía hay que dibujar volando.
 */
export function useBoardAnimations(boardRef, change, { ready, resetKey }) {
  // Las escaleras de este cambio ya terminaron de volar cuando doneWith === change.
  const [doneWith, setDoneWith] = useState(null)
  const leaving = doneWith === change ? [] : change.leaving
  const animated = useRef(null)
  const lastReset = useRef(resetKey)

  // useLayoutEffect: las animaciones arrancan antes de que el navegador pinte,
  // así nunca se ve un cuadro con la carta ya en su lugar final.
  useLayoutEffect(() => {
    if (lastReset.current === resetKey) return
    lastReset.current = resetKey
    finishAnimations(boardRef.current)
  }, [boardRef, resetKey])

  useLayoutEffect(() => {
    const board = boardRef.current
    if (!ready || !board || animated.current === change) return
    animated.current = change
    finishAnimations(board)
    if (change.type === 'none' || change.type === 'undo') return

    const reduced = prefersReducedMotion()
    const ease = getComputedStyle(board).getPropertyValue('--anim-ease').trim() || DEFAULT_EASE
    const find = (id) => board.querySelector(`.column > [data-card="${id}"]`)

    const step = change.type === 'new' ? NEW_GAME_STEP_MS : DEAL_STEP_MS
    flyFromStock(change.dealt.map(find), { step, ease, reduced })
    flip(change.flipped.map(find), { ease, reduced })

    if (change.leaving.length > 0) {
      const runs = change.leaving.map((run) => board.querySelector(`.column__leaving[data-run="${run.slot}"]`))
      const anims = runs.flatMap((el, i) => flyToTray(el, change.leaving[i].slot, { ease, reduced }))
      // finished se cumple al terminar y falla si se corta: en los dos casos se sacan.
      // Solo si siguen siendo las de ahora: si un Deshacer las sacó antes, sus
      // animaciones siguen corriendo fuera de la página y terminan más tarde.
      const done = () => animated.current === change && setDoneWith(change)
      Promise.all(anims.map((anim) => anim.finished)).then(done, done)
    }
  }, [boardRef, change, ready])

  return leaving
}

function rectCenter(rect) {
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
}

/** Las cartas repartidas salen del mazo, una tras otra. */
function flyFromStock(cards, { step, ease, reduced }) {
  const stock = document.querySelector('.stock')
  if (!stock || cards.length === 0) return
  const from = stock.getBoundingClientRect()
  const start = rectCenter(from)

  cards.forEach((el, i) => {
    if (!el) return
    const delay = i * step
    if (reduced) {
      el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150, delay: Math.min(delay, 150), fill: 'backwards' })
      return
    }
    const to = el.getBoundingClientRect()
    const end = rectCenter(to)
    const scale = Math.min(1, from.height / to.height)
    el.animate(
      [
        { transform: `translate(${start.x - end.x}px, ${start.y - end.y}px) scale(${scale})` },
        { transform: 'none' },
      ],
      // fill 'backwards': mientras espera su turno, la carta se queda en el mazo.
      { duration: FLY_MS, delay, easing: ease, fill: 'backwards' },
    )
  })
}

/** La carta que quedó descubierta gira hasta mostrar la cara. */
function flip(cards, { ease, reduced }) {
  for (const el of cards) {
    if (!el) continue
    if (reduced) el.animate([{ opacity: 0.4 }, { opacity: 1 }], { duration: 120 })
    else {
      el.animate([{ transform: 'perspective(600px) rotateY(90deg)' }, { transform: 'none' }], {
        duration: FLIP_MS,
        easing: ease,
      })
    }
  }
}

/** La escalera vuela a su lugar en la franja inferior, empezando por el as. Devuelve las animaciones. */
function flyToTray(runEl, slot, { ease, reduced }) {
  if (!runEl) return []
  const cards = [...runEl.children]
  if (reduced) {
    return [runEl.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' })]
  }
  const target = document.querySelectorAll('.tray__runs > li')[slot]
  if (!target) return []
  const to = target.getBoundingClientRect()
  const end = rectCenter(to)

  return cards.map((el, i) => {
    const from = el.getBoundingClientRect()
    const start = rectCenter(from)
    const scale = Math.min(1, to.height / from.height)
    return el.animate(
      [
        { transform: 'none', opacity: 1 },
        { transform: 'translateY(-8px)', opacity: 1, offset: 0.2 },
        { transform: `translate(${end.x - start.x}px, ${end.y - start.y}px) scale(${scale})`, opacity: 0 },
      ],
      { duration: LEAVE_MS, delay: (cards.length - 1 - i) * LEAVE_STEP_MS, easing: ease, fill: 'both' },
    )
  })
}
