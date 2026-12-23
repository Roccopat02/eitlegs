// Cómo jugar: las reglas en pocas líneas, cada una con un ejemplo hecho con
// las mismas cartas del juego, qué significa cada ícono de la barra y la
// lista de atajos de teclado.

import { Fragment } from 'react'
import { faceUrl } from '../cards/faces.js'
import { INITIAL_SCORE, RUN_BONUS } from '../game/game.js'
import Icon from './Icon.jsx'
import { SHORTCUTS } from './shortcuts.js'
import Modal from './Modal.jsx'

/** Cartas de ejemplo, en columna (encimadas como en la mesa) o en fila. */
function Cards({ cards, layout = 'column', fourColor }) {
  return (
    <span className={`help-cards help-cards--${layout}`} aria-hidden="true">
      {cards.map(([rank, suit], i) =>
        rank === 0 ? (
          <span key={i} className="help-card help-card--down" />
        ) : (
          <img key={i} className="help-card" src={faceUrl({ rank, suit }, fourColor)} alt="" draggable="false" />
        ),
      )}
    </span>
  )
}

// Íconos de la barra. En el celular los datos se ven solo con su ícono.
const ICONS = [
  ['score', 'Puntaje'],
  ['moves', 'Movimientos'],
  ['time', 'Tiempo jugado'],
  ['deals', 'Repartos que quedan'],
  ['runs', 'Escaleras completas'],
  ['pause', 'Pausa y menú'],
  ['undo', 'Deshacer'],
]

function Mark({ ok }) {
  return <span className={`help-mark ${ok ? 'is-ok' : 'is-no'}`} aria-label={ok ? 'Se puede' : 'No se puede'}>{ok ? '✓' : '✕'}</span>
}

function Rule({ title, children, example }) {
  return (
    <section className="help-rule">
      <div className="help-rule__example">{example}</div>
      <div className="help-rule__text">
        <h3>{title}</h3>
        <p>{children}</p>
      </div>
    </section>
  )
}

export default function HelpDialog({ fourColor, onClose }) {
  return (
    <Modal title="Cómo jugar" icon="help" className="modal-backdrop--wide">
      <Rule
        title="El objetivo"
        example={<Cards layout="row" fourColor={fourColor} cards={[[13, 'spades'], [12, 'spades'], [11, 'spades'], [2, 'spades'], [1, 'spades']]} />}
      >
        Armar escaleras del mismo palo, del rey al as. Cada una se retira sola al completarse. Ganás con las 8.
      </Rule>

      <Rule
        title="Mover"
        example={
          <>
            <Cards fourColor={fourColor} cards={[[0], [8, 'hearts'], [7, 'spades']]} />
            <Mark ok />
          </>
        }
      >
        Una carta va sobre otra un número más alta, de cualquier palo. Al destapar una carta boca abajo, se da vuelta sola.
      </Rule>

      <Rule
        title="Mover varias juntas"
        example={
          <>
            <Cards fourColor={fourColor} cards={[[9, 'spades'], [8, 'spades'], [7, 'spades']]} />
            <Mark ok />
            <Cards fourColor={fourColor} cards={[[9, 'spades'], [8, 'hearts'], [7, 'spades']]} />
            <Mark ok={false} />
          </>
        }
      >
        Un grupo se mueve entero solo si está en orden y es todo del mismo palo. En una columna vacía va cualquier carta o grupo.
      </Rule>

      <Rule
        title="Repartir"
        example={<span className="help-stock" aria-hidden="true"><span /><span /><span /></span>}
      >
        El mazo pone una carta nueva en cada columna. No se puede con columnas vacías, salvo que en la mesa queden menos de 10
        cartas.
      </Rule>

      <Rule title="Puntaje" example={<span className="help-score">{INITIAL_SCORE}</span>}>
        Arrancás con {INITIAL_SCORE}. Cada movimiento y cada Deshacer restan 1, y cada escalera suma {RUN_BONUS}.
      </Rule>

      <h3 className="help-keys__title">Íconos de la barra</h3>
      <p className="help-icons__hint">En el celular, tocá un dato para ver qué es.</p>
      <ul className="help-icons">
        {ICONS.map(([icon, label]) => (
          <li key={icon}>
            <Icon name={icon} />
            {label}
          </li>
        ))}
      </ul>

      {/* En pantallas táctiles no se muestran (ver moderno.css). */}
      <h3 className="help-keys__title help-shortcuts">Atajos de teclado</h3>
      <dl className="help-keys help-shortcuts">
        {SHORTCUTS.map(({ keys, action }) => (
          <Fragment key={action}>
            <dt>
              {keys.map((k, i) => (
                <Fragment key={k}>
                  {i > 0 && ' + '}
                  <kbd>{k}</kbd>
                </Fragment>
              ))}
            </dt>
            <dd>{action}</dd>
          </Fragment>
        ))}
      </dl>

      <div className="modal__actions">
        <button type="button" className="btn" onClick={onClose} autoFocus>
          Entendido
        </button>
      </div>
    </Modal>
  )
}
