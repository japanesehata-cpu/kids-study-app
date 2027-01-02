import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { BigButton } from '../lib/BigButton'
import { friendsAfter } from '../rules/gifts'
import { isHome } from '../state/session'
import { loadSave } from '../state/save'
import { Drift } from '../view/Drift'
import { Friends } from '../view/Friends'
import '../view/going-home.css'
import type { Screen } from '../view/GoingHome'
import { IconArt } from '../view/IconArt'
import { MEADOW } from '../view/motion/layout'
import { PictureArt } from '../view/PictureArt'
import { loadPictures } from '../view/pictures'
import { S } from '../view/strings'
import { Backdrop, World } from '../view/World'
import { Restart } from './Restart'

const TITLE = S.app.split(' ')

export function StartScreen({ onOpen }: { onOpen: (screen: Screen) => void }) {
  useEffect(loadPictures, [])
  /** Everybody who has come to play so far lives here now. */
  const [friends] = useState(() => {
    const save = loadSave()
    return friendsAfter(save.trips + (isHome(save) ? 1 : 0))
  })
  return (
    <div className="screen start">
      <Backdrop daytime="noon" />
      <Drift night={false} />
      <h1 aria-label={S.app}>
        <span className="start-whose">{TITLE[0]}</span>
        <span className="start-name">{[...TITLE[1]].map((letter, i) => <span key={i}>{letter}</span>)}</span>
      </h1>
      <BigButton className="start-play" label={S.play} onClick={() => onOpen('trip')}>
        <span className="stage" aria-hidden="true">
          <World layout={MEADOW}>
            <span className="house">
              <PictureArt name="house" emoji="🏡" />
            </span>
            <Friends friends={friends} touch={false} />
            <span className="start-cat">
              <motion.span animate={{ y: [0, '-7%', 0], rotate: [-2, 2, -2] }} transition={{ duration: 1.3, repeat: Infinity, ease: 'easeInOut' }}>
                <PictureArt name="cat-walk" emoji="🐱" />
              </motion.span>
            </span>
          </World>
        </span>
        <span className="start-label">{S.play}</span>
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
