import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { BigButton } from '../lib/BigButton'
import type { Friend } from '../rules/friends'
import { loadSave } from '../state/save'
import { PrincessArt } from '../view/art'
import { Drift } from '../view/Drift'
import { FriendArt } from '../view/FriendArt'
import type { Place } from '../view/HideAndSeek'
import '../view/hide-and-seek.css'
import { Peeking } from '../view/Peeking'
import { forestStyle, loadPictures } from '../view/pictures'
import { S } from '../view/strings'
import { loadVoice } from '../view/voice'
import { Restart } from './Restart'

const TITLE = S.app.split(' ')
/** Until three have been found. */
const FIRST: Friend[] = ['rabbit', 'bear', 'chick']
const HIDEOUTS = [
  { cover: 'flowerbush', spot: { x: 19, y: 46 }, delay: 0.6 },
  { cover: 'log', spot: { x: 81, y: 42 }, delay: 2 },
  { cover: 'bush', spot: { x: 17, y: 2 }, delay: 3.4 },
] as const

export function StartScreen({ onOpen }: { onOpen: (place: Place) => void }) {
  useEffect(() => {
    loadPictures()
    loadVoice()
  }, [])
  /** Friends she knows wait here for the next game. */
  const [hiding] = useState(() => [...loadSave().recent.slice(-3), ...FIRST].filter((friend, i, all) => all.indexOf(friend) === i).slice(0, 3))
  return (
    <div className="screen start" style={forestStyle}>
      <Drift />
      <h1 aria-label={S.app}>
        <span className="start-whose">{TITLE[0]}</span>
        <span className="start-name">{[...TITLE[1]].map((letter, i) => <span key={i}>{letter}</span>)}</span>
      </h1>
      <BigButton className="start-play" label={S.play} onClick={() => onOpen('forest')}>
        <span className="start-scene" aria-hidden="true">
          {HIDEOUTS.map((hideout, i) => <Peeking key={hideout.cover} friend={hiding[i]} {...hideout} />)}
          <motion.span className="start-princess" animate={{ y: [0, -7, 0], rotate: [-1.2, 1.2, -1.2] }} transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}>
            <PrincessArt mood="count" />
          </motion.span>
        </span>
        <span className="start-label">{S.play}</span>
      </BigButton>
      <BigButton className="start-plaza" label={S.plaza} onClick={() => onOpen('plaza')}>
        {(['bear', 'rabbit', 'chick'] as const).map((friend) => <FriendArt key={friend} friend={friend} />)}
      </BigButton>
      <Restart onStart={() => onOpen('forest')} />
      <small className="start-credit">{S.voiceCredit}</small>
    </div>
  )
}
