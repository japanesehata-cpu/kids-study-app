import { motion } from 'framer-motion'
import { BigButton } from '../lib/BigButton'
import type { Place } from '../view/MagicSoup'
import { PrincessArt } from '../view/PrincessArt'
import { S } from '../view/strings'

export function StartScreen({ onOpen }: { onOpen: (place: Place) => void }) {
  return (
    <div className="screen start">
      <h1>{S.app}</h1>
      <BigButton className="start-character" label={S.play} onClick={() => onOpen('kitchen')}>
        <motion.span className="start-art" animate={{ y: [0, -10, 0] }} transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}>
          <PrincessArt />
        </motion.span>
        <span className="start-play">▶</span>
      </BigButton>
      <BigButton className="icon start-castle" label={S.castle} onClick={() => onOpen('castle')}>
        🏰
      </BigButton>
    </div>
  )
}
