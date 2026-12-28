import { motion } from 'framer-motion'
import { useEffect } from 'react'
import { BigButton } from '../lib/BigButton'
import { ConductorArt } from '../view/art'
import { FriendArt } from '../view/FriendArt'
import { IconArt } from '../view/IconArt'
import { loadInstruments } from '../view/instruments'
import { PictureArt } from '../view/PictureArt'
import { loadPictures } from '../view/pictures'
import { Scenery } from '../view/Scenery'
import type { Screen } from '../view/SoundParade'
import { S } from '../view/strings'
import { Restart } from './Restart'

export function StartScreen({ onOpen }: { onOpen: (screen: Screen) => void }) {
  useEffect(() => {
    loadPictures()
    loadInstruments()
  }, [])
  return (
    <div className="screen start">
      <Scenery place="town" />
      <h1>{S.app}</h1>
      <BigButton className="start-character" label={S.play} onClick={() => onOpen('parade')}>
        <span className="start-band">
          {(['bear', 'rabbit'] as const).map((friend, i) => (
            <motion.span key={friend} className={`start-friend ${friend}`} animate={{ y: ['0%', '-8%', '0%'] }} transition={{ duration: 1.1, delay: i * 0.55, repeat: Infinity, ease: 'easeInOut' }}>
              <FriendArt friend={friend} />
            </motion.span>
          ))}
          <motion.span className="start-art" animate={{ y: [0, -8, 0] }} transition={{ duration: 1.1, delay: 0.28, repeat: Infinity, ease: 'easeInOut' }}>
            <ConductorArt />
          </motion.span>
        </span>
        <span className="start-play">
          <IconArt icon="arrow" />
        </span>
      </BigButton>
      <BigButton className="start-shelf" label={S.shelf} onClick={() => onOpen('shelf')}>
        <PictureArt name="music-box" emoji="🎁" />
      </BigButton>
      <Restart onStart={() => onOpen('parade')} />
      <small className="start-note">
        <b>{S.aim}</b>
        <b>{S.aimMake}</b>
        {S.muteNote}
      </small>
    </div>
  )
}
