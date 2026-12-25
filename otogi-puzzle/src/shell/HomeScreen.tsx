import { motion } from 'framer-motion'
import { BigButton } from '../shared/BigButton'
import { GAMES } from './gameRegistry'
import type { GameEntry } from '../shared/gameTypes'

export function HomeScreen({ onOpen }: { onOpen: (game: GameEntry, start?: string) => void }) {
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
          </section>
        ))}
      </div>
    </div>
  )
}
