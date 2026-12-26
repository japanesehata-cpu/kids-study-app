import { motion } from 'framer-motion'
import { useEffect } from 'react'
import { BigButton } from '../lib/BigButton'
import { PrincessArt } from '../view/art'
import { FriendArt } from '../view/FriendArt'
import type { Place } from '../view/HideAndSeek'
import { IconArt } from '../view/IconArt'
import { forestStyle, loadPictures } from '../view/pictures'
import { S } from '../view/strings'
import { loadVoice } from '../view/voice'
import { Restart } from './Restart'

export function StartScreen({ onOpen }: { onOpen: (place: Place) => void }) {
  useEffect(() => {
    loadPictures()
    loadVoice()
  }, [])
  return (
    <div className="screen start" style={forestStyle}>
      <h1>{S.app}</h1>
      <BigButton className="start-character" label={S.play} onClick={() => onOpen('forest')}>
        <motion.span className="start-art" animate={{ y: [0, -10, 0] }} transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}>
          <PrincessArt mood="count" />
        </motion.span>
        <span className="start-play">
          <IconArt icon="arrow" />
        </span>
      </BigButton>
      <BigButton className="start-plaza" label={S.plaza} onClick={() => onOpen('plaza')}>
        {(['bear', 'rabbit', 'chick'] as const).map((friend) => <FriendArt key={friend} friend={friend} />)}
      </BigButton>
      <Restart onStart={() => onOpen('forest')} />
      <small className="start-credit">{S.voiceCredit}</small>
    </div>
  )
}
