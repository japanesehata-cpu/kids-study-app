import { useState } from 'react'
import { BigButton } from '../shared/BigButton'
import { GAMES } from './gameRegistry'
import type { GameEntry } from '../shared/gameTypes'

const TITLE = [...'おとぎパズル']

export function HomeScreen({ onOpen }: { onOpen: (game: GameEntry, start?: string) => void }) {
  const [restarting, setRestarting] = useState<GameEntry | null>(null)
  const single = GAMES.length === 1
  return (
    <div className={`screen home${single ? ' single' : ''}`} style={{ backgroundImage: `url(${GAMES[0].backdrop})` }}>
      <h1 className="home-title" aria-label={TITLE.join('')}>
        {TITLE.map((letter, i) => (
          <span key={i} aria-hidden="true">
            {letter}
          </span>
        ))}
      </h1>
      <div className="home-games">
        {GAMES.map((game) => (
          <section key={game.id} className="home-game">
            <BigButton className="home-character" label={`${game.name} あそぶ`} onClick={() => onOpen(game)}>
              <span className="home-art">
                <game.Character />
              </span>
              <span className="home-name">{game.name}</span>
              <span className="home-play">あそぶ</span>
            </BigButton>
            <div className="home-more">
              {game.extra && (
                <BigButton className="home-extra" onClick={() => onOpen(game, game.extra!.start)}>
                  <game.extra.Icon />
                  {game.extra.label}
                </BigButton>
              )}
              <BigButton className="home-restart" onClick={() => setRestarting(game)}>
                はじめから
              </BigButton>
            </div>
          </section>
        ))}
      </div>
      {restarting && (
        <div className="overlay">
          <div className="panel" role="alertdialog" aria-label="はじめから あそぶ？">
            <p className="big">はじめから あそぶ？</p>
            <p>{restarting.restart.warning}</p>
            <BigButton className="main" onClick={() => setRestarting(null)}>
              やめる
            </BigButton>
            <BigButton
              onClick={() => {
                restarting.restart.erase()
                onOpen(restarting)
              }}
            >
              けして はじめる
            </BigButton>
          </div>
        </div>
      )}
    </div>
  )
}
