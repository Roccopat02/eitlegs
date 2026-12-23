// Menú de pausa: se abre con el botón Pausa o con Esc. Mientras está abierto
// el reloj no corre. Tiene el mismo diseño y los mismos íconos que el inicio,
// y desde acá se puede cambiar la mesa y el dorso sin dejar la partida.

import { resumeDetail } from './format.js'
import Icon from './Icon.jsx'
import { MenuAction, MenuGrid, MenuPanel } from './Menu.jsx'
import { useOpenAtTop } from '../hooks/useOpenAtTop.js'

/** resume: datos de la partida en curso ({ difficulty, elapsedMs, score }). */
export default function PauseMenu({ resume, onResume, onRestart, onNewGame, onAppearance, onStats, onOptions, onHelp, onHome }) {
  const scrollRef = useOpenAtTop()
  return (
    <div className="screen screen--over pause" ref={scrollRef} role="dialog" aria-modal="true" aria-labelledby="pause-title">
      <div className="screen__inner">
        <header className="pause__header">
          <span className="pause__icon">
            <Icon name="pause" />
          </span>
          <h2 id="pause-title" className="pause__title">
            Pausa
          </h2>
        </header>

        <MenuPanel>
          <MenuAction primary icon="play" label="Seguir" detail={resume ? resumeDetail(resume) : null} onClick={onResume} autoFocus />
          <MenuAction icon="restart" label="Reiniciar este mismo reparto" onClick={onRestart} />
          <MenuAction icon="newGame" label="Nueva partida" onClick={onNewGame} />
          <MenuGrid
            items={[
              ['Personalizar', 'palette', onAppearance],
              ['Estadísticas', 'stats', onStats],
              ['Opciones', 'options', onOptions],
              ['Cómo jugar', 'help', onHelp],
            ]}
          />
          <MenuAction icon="home" label="Ir al inicio" onClick={onHome} />
        </MenuPanel>
      </div>
    </div>
  )
}
