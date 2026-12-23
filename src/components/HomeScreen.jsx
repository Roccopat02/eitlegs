// Pantalla de inicio: lo primero que se ve al abrir el juego. Tapa la mesa
// (que sigue debajo, quieta) y lleva a todo lo demás.

import { faceUrl } from '../cards/faces.js'
import { DIFFICULTY_NAMES } from './difficulties.js'
import { formatTime } from './format.js'

const FAN = [
  [13, 'spades'],
  [12, 'hearts'],
  [11, 'diamonds'],
  [1, 'spades'],
]

/** resume: datos de la partida para retomar ({ difficulty, elapsedMs, score }), o null. */
export default function HomeScreen({ resume, fourColor, onContinue, onNewGame, onStats, onAppearance, onOptions, onHelp }) {
  const secondary = [
    ['Estadísticas', onStats],
    ['Personalizar', onAppearance],
    ['Opciones', onOptions],
    ['Cómo jugar', onHelp],
  ]
  return (
    <div className="home" role="dialog" aria-modal="true" aria-labelledby="home-title">
      <div className="home__inner">
        <div className="home__fan" aria-hidden="true">
          {FAN.map(([rank, suit], i) => (
            <img key={i} className="home__card" style={{ '--i': i }} src={faceUrl({ rank, suit }, fourColor)} alt="" draggable="false" />
          ))}
        </div>
        <h1 id="home-title" className="home__title">
          Eitlegs
        </h1>
        <p className="home__subtitle">Solitario Spider</p>

        <div className="home__menu">
          {resume && (
            <button type="button" className="btn btn--big btn--primary home__continue" onClick={onContinue} autoFocus>
              <span className="btn__main">Continuar</span>
              <span className="btn__detail">
                {DIFFICULTY_NAMES[resume.difficulty]} · {formatTime(resume.elapsedMs)} · {resume.score} puntos
              </span>
            </button>
          )}
          <button type="button" className={`btn btn--item${resume ? '' : ' btn--primary'}`} onClick={onNewGame} autoFocus={!resume}>
            Nueva partida
          </button>
          <div className="home__grid">
            {secondary.map(([label, onClick]) => (
              <button key={label} type="button" className="btn btn--item" onClick={onClick}>
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
