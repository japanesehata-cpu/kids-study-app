import { motion } from 'framer-motion'
import { useEffect } from 'react'
import { BigButton } from '../lib/BigButton'
import type { Screen } from '../view/GoingHome'
import { IconArt } from '../view/IconArt'
import { PictureArt } from '../view/PictureArt'
import { loadPictures } from '../view/pictures'
import { S } from '../view/strings'
import { Backdrop } from '../view/World'
import { Restart } from './Restart'

export function StartScreen({ onOpen }: { onOpen: (screen: Screen) => void }) {
  useEffect(loadPictures, [])
  return (
    <div className="screen start">
      <Backdrop daytime="noon" />
      <h1>{S.app}</h1>
      <BigButton className="start-character" label={S.play} onClick={() => onOpen('trip')}>
        <span className="start-band">
          <span className="start-house">
            <PictureArt name="house" emoji="🏡" />
          </span>
          <motion.span className="start-art" animate={{ y: [0, -8, 0], rotate: [-2, 2, -2] }} transition={{ duration: 1.3, repeat: Infinity, ease: 'easeInOut' }}>
            <PictureArt name="cat-walk" emoji="🐱" />
          </motion.span>
        </span>
        <span className="start-play">
          <IconArt icon="arrow" />
        </span>
      </BigButton>
      <BigButton className="start-album" label={S.album} onClick={() => onOpen('album')}>
        <IconArt icon="album" />
      </BigButton>
      <Restart onStart={() => onOpen('trip')} />
      <small className="start-note">
        <b>{S.aim}</b>
        {S.muteNote}
      </small>
    </div>
  )
}
