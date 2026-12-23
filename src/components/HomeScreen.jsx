// Pantalla de inicio: lo primero que se ve al abrir el juego. Tapa la mesa
// (que sigue debajo, quieta) y lleva a todo lo demás.

import { resumeDetail } from './format.js'
import { LogoMark } from './Logo.jsx'
import { MenuAction, MenuGrid, MenuPanel } from './Menu.jsx'
import { useOpenAtTop } from '../hooks/useOpenAtTop.js'

/** resume: datos de la partida para retomar ({ difficulty, elapsedMs, score }), o null. */
export default function HomeScreen({ resume, onContinue, onNewGame, onStats, onAppearance, onOptions, onHelp }) {
  const scrollRef = useOpenAtTop()
  return (
    <div className="screen home" ref={scrollRef} role="dialog" aria-modal="true" aria-labelledby="home-title">
      <div className="screen__inner">
        <header className="home__brand">
          <LogoMark className="home__logo" />
          <h1 id="home-title" className="home__title">
            Eitlegs
          </h1>
          <p className="home__subtitle">Solitario Spider</p>
        </header>

        <MenuPanel>
          {resume && <MenuAction primary icon="play" label="Continuar" detail={resumeDetail(resume)} onClick={onContinue} autoFocus />}
          <MenuAction
            primary={!resume}
            icon="newGame"
            label="Nueva partida"
            detail={resume ? null : 'Fácil, media o difícil'}
            onClick={onNewGame}
            autoFocus={!resume}
          />
          <MenuGrid
            items={[
              ['Estadísticas', 'stats', onStats],
              ['Personalizar', 'palette', onAppearance],
              ['Opciones', 'options', onOptions],
              ['Cómo jugar', 'help', onHelp],
            ]}
          />
        </MenuPanel>
      </div>
    </div>
  )
}
