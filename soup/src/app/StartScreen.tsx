import { motion } from 'framer-motion'
import { useEffect } from 'react'
import { BigButton } from '../lib/BigButton'
import type { Place } from '../view/MagicSoup'
import { PrincessArt } from '../view/PrincessArt'
import { loadPictures } from '../view/pictures'
import { S } from '../view/strings'

export function StartScreen({ onOpen }: { onOpen: (place: Place) => void }) {
  useEffect(loadPictures, [])
  return (
    <div className="screen start">
      <h1>{S.app}</h1>
      <BigButton className="start-character" label={S.play} onClick={() => onOpen('kitchen')}>
        <motion.span className="start-art" animate={{ y: [0, -10, 0] }} transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}>
          <PrincessArt whole />
        </motion.span>
        <span className="start-play">▶</span>
      </BigButton>
      <BigButton className="icon start-castle" label={S.castle} onClick={() => onOpen('castle')}>
        🏰
      </BigButton>
    </div>
  )
}
