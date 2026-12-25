import { motion } from 'framer-motion'
import { useState } from 'react'
import { BigButton } from '../shared/BigButton'
import { GAMES } from './gameRegistry'
import type { GameEntry } from '../shared/gameTypes'

export function HomeScreen({ onOpen }: { onOpen: (game: GameEntry, start?: string) => void }) {
  const [restarting, setRestarting] = useState<GameEntry | null>(null)

  return (
    <div className={`screen home${GAMES.length === 1 ? ' single' : ''}`}>
      <h1>おとぎパズル</h1>
      <div className="home-games">
        {GAMES.map((game) => (
          <section key={game.id} className="home-game">
            <BigButton className="home-character" onClick={() => onOpen(game)}>
              <motion.span className="home-art" animate={{ y: [0, -10, 0] }} transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}>
                <game.Character />
              </motion.span>
              <span className="home-name">{game.name}</span>
              <span className="home-play">▶ あそぶ</span>
            </BigButton>
            {game.extra && (
              <BigButton onClick={() => onOpen(game, game.extra!.start)}>
                {game.extra.icon} {game.extra.label}
              </BigButton>
            )}
            <BigButton className="home-restart" onClick={() => setRestarting(game)}>
              はじめから
            </BigButton>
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
