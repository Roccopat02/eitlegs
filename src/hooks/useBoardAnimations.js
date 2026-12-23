// Animaciones del tablero: repartir, dar vuelta y retirar escaleras.
//
// Son solo dibujo. La partida ya cambió antes de que empiecen y las cartas ya
// están en su lugar final en el DOM: cada animación las hace venir desde otro
// lado con transform (Web Animations API, element.animate). Por eso:
// - No frenan nada: se puede arrastrar, tocar o repartir mientras corren.
// - Si llega otro cambio (una jugada, Deshacer, una partida nueva), un cambio
//   de tamaño, las que estaban corriendo se terminan en el acto y
//   cada carta queda donde la partida dice.
//
// Las escaleras retiradas ya no están en la partida: el tablero las dibuja
// aparte ("leaving") mientras vuelan a la franja inferior, y después las saca.
//
// Las cartas que se reparten boca arriba ya tienen la cara a la vista en el
// DOM. Para que no se vean antes de tiempo, cada una tiene adentro un dorso
// (.card__cover) que la tapa mientras espera en el mazo y mientras vuela, y
// se va justo cuando la carta gira al llegar.
//
// speed (opciones): 1 normal, 0.5 rápidas, 0 sin animaciones.

import { useLayoutEffect, useRef, useState } from 'react'
import { finishAnimations, motionMode } from '../components/motion.js'

// Arranca rápido y se posa despacio, como una carta que se desliza sobre la mesa.
const EASE = 'cubic-bezier(0.22, 0.8, 0.3, 1)'
const FLY_MS = 260
const DEAL_STEP_MS = 30 // entre carta y carta de un reparto
const NEW_GAME_STEP_MS = 9 // al empezar son 54: más rápido, para que no se haga largo
const FLIP_MS = 220
const LAND_FLIP_MS = 160 // el giro de una carta repartida boca arriba, al llegar
const LEAVE_MS = 380
const LEAVE_STEP_MS = 22

/**
 * change: lo que devuelve useGameChanges.
 * ready: si las cartas ya están dibujadas (el tablero se midió).
 * resetKey: cuando cambia (el tamaño), se terminan todas las animaciones.
 * speed: 1 normal, 0.5 rápidas, 0 sin animaciones.
 * Devuelve las escaleras que todavía hay que dibujar volando.
 */
export function useBoardAnimations(boardRef, change, { ready, resetKey, speed = 1 }) {
  // Las escaleras de este cambio ya terminaron de volar cuando doneWith === change.
  const [doneWith, setDoneWith] = useState(null)
  const mode = motionMode(speed)
  const leaving = doneWith === change || mode === 'none' ? [] : change.leaving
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
    if (change.type === 'none' || change.type === 'undo' || mode === 'none') return

    const reduced = mode === 'reduced'
    const k = speed // todas las duraciones se multiplican por esto
    const ease = EASE
    const find = (id) => board.querySelector(`.column > [data-card="${id}"]`)

    const step = (change.type === 'new' ? NEW_GAME_STEP_MS : DEAL_STEP_MS) * k
    flyFromStock(change.dealt.map(find), { step, ease, reduced, k })
    flip(change.flipped.map(find), { ease, reduced, k })

    if (change.leaving.length > 0) {
      const runs = change.leaving.map((run) => board.querySelector(`.column__leaving[data-run="${run.slot}"]`))
      const anims = runs.flatMap((el, i) => flyToTray(el, change.leaving[i].slot, { ease, reduced, k }))
      // finished se cumple al terminar y falla si se corta: en los dos casos se sacan.
      // Solo si siguen siendo las de ahora: si un Deshacer las sacó antes, sus
      // animaciones siguen corriendo fuera de la página y terminan más tarde.
      const done = () => animated.current === change && setDoneWith(change)
      Promise.all(anims.map((anim) => anim.finished)).then(done, done)
    }
  }, [boardRef, change, ready, mode, speed])

  return leaving
}

function rectCenter(rect) {
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
}

/**
 * Las cartas repartidas salen del mazo, una tras otra, boca abajo. Las que
 * quedan boca arriba giran al llegar: la carta se angosta hasta ser una línea,
 * en ese momento se va el dorso que la tapaba, y se vuelve a abrir con la cara.
 */
function flyFromStock(cards, { step, ease, reduced, k }) {
  const stock = document.querySelector('.stock')
  if (!stock || cards.length === 0) return
  const from = stock.getBoundingClientRect()
  const start = rectCenter(from)

  cards.forEach((el, i) => {
    if (!el) return
    const delay = i * step
    if (reduced) {
      el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150 * k, delay: Math.min(delay, 150), fill: 'backwards' })
      return
    }
    const to = el.getBoundingClientRect()
    const end = rectCenter(to)
    const scale = Math.min(1, from.height / to.height)
    const away = `translate(${start.x - end.x}px, ${start.y - end.y}px) scale(${scale})`
    const cover = el.querySelector('.card__cover')
    // fill 'backwards': mientras espera su turno, la carta se queda en el mazo
    // (y, si va boca arriba, tapada por su dorso).
    if (!cover) {
      el.animate([{ transform: away }, { transform: 'none' }], { duration: FLY_MS * k, delay, easing: ease, fill: 'backwards' })
      return
    }
    const fly = FLY_MS * k
    const duration = fly + LAND_FLIP_MS * k
    const landed = fly / duration // en qué parte de la animación termina el vuelo
    const half = landed + (1 - landed) / 2 // la carta de canto: se cambia el dorso por la cara
    el.animate(
      [
        { transform: away, easing: ease },
        { transform: 'none', offset: landed, easing: 'ease-in' },
        { transform: 'scaleX(0)', offset: half, easing: 'ease-out' },
        { transform: 'none' },
      ],
      { duration, delay, fill: 'backwards' },
    )
    cover.animate(
      [{ opacity: 1 }, { opacity: 1, offset: half }, { opacity: 0, offset: half }, { opacity: 0 }],
      { duration, delay, fill: 'backwards' },
    )
  })
}

/** La carta que quedó descubierta gira hasta mostrar la cara. */
function flip(cards, { ease, reduced, k }) {
  for (const el of cards) {
    if (!el) continue
    if (reduced) el.animate([{ opacity: 0.4 }, { opacity: 1 }], { duration: 120 * k })
    else {
      el.animate([{ transform: 'perspective(600px) rotateY(90deg)' }, { transform: 'none' }], {
        duration: FLIP_MS * k,
        easing: ease,
      })
    }
  }
}

/** La escalera vuela a su lugar en la franja inferior, empezando por el as. Devuelve las animaciones. */
function flyToTray(runEl, slot, { ease, reduced, k }) {
  if (!runEl) return []
  const cards = [...runEl.children]
  if (reduced) {
    return [runEl.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200 * k, fill: 'forwards' })]
  }
  // En el celular acostado la franja de las escaleras no se ve: la escalera
  // vuela al dato "Escaleras" de la barra.
  const slotEl = document.querySelectorAll('.tray__runs > li')[slot]
  const target = slotEl?.getClientRects().length ? slotEl : document.querySelector('.stat--runs')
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
      { duration: LEAVE_MS * k, delay: (cards.length - 1 - i) * LEAVE_STEP_MS * k, easing: ease, fill: 'both' },
    )
  })
}
