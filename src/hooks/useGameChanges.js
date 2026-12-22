// Qué cambió en la última actualización de la partida (ver
// src/components/transitions.js). Lo usan las animaciones, los sonidos y la
// celebración.
//
// Se calcula mientras se dibuja, comparando con la partida del dibujo anterior
// que se guarda en el estado. Es la forma que recomienda React para "reaccionar"
// a un cambio de props sin un efecto: llamar a setX durante el dibujo hace que
// React lo repita enseguida con el valor nuevo, antes de mostrar nada.

import { useState } from 'react'
import { describeTransition } from '../components/transitions.js'

export function useGameChanges(game) {
  // Al abrir la página no se anima la partida guardada: arranca quieta.
  const [seen, setSeen] = useState(game)
  const [change, setChange] = useState(() => describeTransition(game, game))
  if (game !== seen) {
    setSeen(game)
    setChange(describeTransition(seen, game))
  }
  return change
}
