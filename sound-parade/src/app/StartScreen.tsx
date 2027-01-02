import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { BigButton } from '../lib/BigButton'
import { companyAfter } from '../rules/company'
import type { Friend } from '../rules/members'
import { loadSave } from '../state/save'
import { ConductorArt } from '../view/art'
import { FriendArt } from '../view/FriendArt'
import { loadInstruments } from '../view/instruments'
import { PictureArt } from '../view/PictureArt'
import { loadPictures } from '../view/pictures'
import { Scenery } from '../view/Scenery'
import type { Screen } from '../view/SoundParade'
import '../view/sound-parade.css'
import { S } from '../view/strings'
import { Restart } from './Restart'

const TITLE = S.app.split(' ')

export function StartScreen({ onOpen }: { onOpen: (screen: Screen) => void }) {
  useEffect(() => {
    loadPictures()
    loadInstruments()
  }, [])
  /** Everybody who marches with ココ by now. */
  const [friends] = useState(() => {
    const { parades, marched } = loadSave()
    return companyAfter(parades + (marched ? 1 : 0)).friends
  })
  return (
    <div className="screen start">
      <Scenery place="town" />
      <span className="start-wagon wagon" aria-hidden="true" />
      <h1 aria-label={S.app}>
        <span className="start-whose">{TITLE[0]}</span>
        <span className="start-name">{[...TITLE[1]].map((letter, i) => <span key={i}>{letter}</span>)}</span>
      </h1>
      <BigButton className="start-play" label={S.play} onClick={() => onOpen('parade')}>
        <span className="start-band" aria-hidden="true">
          <span className="start-row back">{friends.slice(4).map((friend, i) => <Marcher key={friend} friend={friend} at={i + 1} />)}</span>
          <span className="start-row">{friends.slice(0, 4).map((friend, i) => <Marcher key={friend} friend={friend} at={i} />)}</span>
          <motion.span className="start-art" animate={{ y: [0, -8, 0] }} transition={{ duration: 1.1, delay: 0.28, repeat: Infinity, ease: 'easeInOut' }}>
            <ConductorArt />
          </motion.span>
        </span>
        <span className="start-label">{S.play}</span>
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

/** Marks time: every other one is up. */
function Marcher({ friend, at }: { friend: Friend; at: number }) {
  return (
    <motion.span className="start-friend" animate={{ y: ['0%', '-8%', '0%'] }} transition={{ duration: 1.1, delay: (at % 2) * 0.55, repeat: Infinity, ease: 'easeInOut' }}>
      <FriendArt friend={friend} />
    </motion.span>
  )
}
