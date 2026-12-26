import { motion } from 'framer-motion'
import { useEffect } from 'react'
import { BigButton } from '../lib/BigButton'
import { CakeBase, PrincessArt } from '../view/art'
import { IconArt } from '../view/IconArt'
import { loadPictures, roomStyle } from '../view/pictures'
import { S } from '../view/strings'
import { Restart } from './Restart'
import type { Place } from '../view/TeaParty'
import { loadVoice } from '../view/voice'

export function StartScreen({ onOpen }: { onOpen: (place: Place) => void }) {
  useEffect(() => {
    loadPictures()
    loadVoice()
  }, [])
  return (
    <div className="screen start">
      <span className="start-room" style={roomStyle} aria-hidden="true" />
      <h1>{S.app}</h1>
      <BigButton className="start-character" label={S.play} onClick={() => onOpen('party')}>
        <motion.span className="start-art" animate={{ y: [0, -10, 0] }} transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}>
          <PrincessArt />
        </motion.span>
        <span className="start-play">
          <IconArt icon="arrow" />
        </span>
      </BigButton>
      <BigButton className="start-shelf" label={S.shelf} onClick={() => onOpen('shelf')}>
        <CakeBase color="pink" />
      </BigButton>
      <Restart onStart={() => onOpen('party')} />
      <small className="start-credit">{S.voiceCredit}</small>
    </div>
  )
}
