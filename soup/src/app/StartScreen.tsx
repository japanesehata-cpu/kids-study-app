import { motion } from 'framer-motion'
import { useEffect } from 'react'
import { BigButton } from '../lib/BigButton'
import type { Place } from '../view/MagicSoup'
import { IconArt } from '../view/IconArt'
import { PrincessArt } from '../view/PrincessArt'
import { loadPictures, pictureUrl } from '../view/pictures'
import { S } from '../view/strings'
import { Restart } from './Restart'

export function StartScreen({ onOpen }: { onOpen: (place: Place) => void }) {
  useEffect(loadPictures, [])
  return (
    <div className="screen start" style={{ backgroundImage: `url(${pictureUrl('kitchen')})` }}>
      <h1>{S.app}</h1>
      <BigButton className="start-character" label={S.play} onClick={() => onOpen('kitchen')}>
        <motion.span className="start-art" animate={{ y: [0, -10, 0] }} transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}>
          <PrincessArt />
        </motion.span>
        <span className="start-play">
          <IconArt icon="arrow" />
        </span>
      </BigButton>
      <BigButton className="icon start-castle" label={S.castle} onClick={() => onOpen('castle')}>
        <IconArt icon="castle" />
      </BigButton>
      <Restart onStart={() => onOpen('kitchen')} />
    </div>
  )
}
