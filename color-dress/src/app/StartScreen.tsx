import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { BigButton } from '../lib/BigButton'
import { loadSave, type DressColors } from '../state/save'
import { Backdrop } from '../view/Backdrop'
import type { Screen } from '../view/ColorDress'
import { DressArt } from '../view/DressArt'
import { IconArt } from '../view/IconArt'
import { loadPictures } from '../view/pictures'
import { S } from '../view/strings'
import { Restart } from './Restart'

/** Until she has made one herself. */
const FIRST_DRESS: DressColors = { ribbon: 'rose', sleeves: 'blossom', skirt: 'pink' }

export function StartScreen({ onOpen }: { onOpen: (screen: Screen) => void }) {
  useEffect(loadPictures, [])
  const [dress] = useState(() => loadSave().closet.at(-1) ?? FIRST_DRESS)
  return (
    <div className="screen start">
      <Backdrop name="workshop" />
      <h1>{S.app}</h1>
      <BigButton className="start-character" label={S.play} onClick={() => onOpen('dress')}>
        <motion.span className="start-art" animate={{ y: [0, -6, 0], rotate: [-1.5, 1.5, -1.5] }} transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}>
          <DressArt wearer="coco" colors={dress} />
        </motion.span>
        <span className="start-play">
          <IconArt icon="arrow" />
        </span>
      </BigButton>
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
