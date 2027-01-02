import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { BigButton } from '../lib/BigButton'
import { DROPS } from '../rules/colors'
import { loadSave, type DressColors } from '../state/save'
import { Backdrop } from '../view/Backdrop'
import type { Screen } from '../view/ColorDress'
import { DressArt } from '../view/DressArt'
import { DropArt } from '../view/DropArt'
import { IconArt } from '../view/IconArt'
import { PictureArt } from '../view/PictureArt'
import { loadPictures } from '../view/pictures'
import { S } from '../view/strings'
import { Restart } from './Restart'

const TITLE = S.app.split(' ')

/** Until she has made one herself. */
const FIRST_DRESS: DressColors = { ribbon: 'rose', sleeves: 'blossom', skirt: 'pink' }

export function StartScreen({ onOpen }: { onOpen: (screen: Screen) => void }) {
  useEffect(loadPictures, [])
  const [{ dress, best }] = useState(() => {
    const { closet, best } = loadSave()
    return { dress: closet.at(-1) ?? FIRST_DRESS, best }
  })
  return (
    <div className="screen start">
      <Backdrop name="workshop" />
      <h1 aria-label={S.app}>
        <span className="start-whose">{TITLE[0]}</span>
        <span className="start-name">{[...TITLE[1]].map((letter, i) => <span key={i}>{letter}</span>)}</span>
      </h1>
      <BigButton className="start-play" label={S.play} onClick={() => onOpen('dress')}>
        <span className="start-scene" aria-hidden="true">
          {DROPS.map((drop) => <span key={drop} className="start-drop"><DropArt color={drop} /></span>)}
          <motion.span className="start-art" animate={{ rotate: [-1.5, 1.5, -1.5], scaleY: [1, 1.012, 1] }} transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}>
            <DressArt wearer="coco" colors={dress} />
          </motion.span>
        </span>
        <span className="start-label">{S.play}</span>
      </BigButton>
      {best > 0 && <p className="start-best"><i><PictureArt name="crown" emoji="👑" /></i>{S.best(best)}</p>}
      <span className="start-more">
        <BigButton className="start-book" label={S.book} onClick={() => onOpen('book')}>
          <IconArt icon="book" />
        </BigButton>
        <BigButton className="start-book" label={S.closet} onClick={() => onOpen('closet')}>
          <IconArt icon="closet" />
        </BigButton>
      </span>
      <Restart onStart={() => onOpen('dress')} />
      <small className="start-note">
        <b>{S.aim}</b>
        {S.muteNote}
      </small>
    </div>
  )
}
