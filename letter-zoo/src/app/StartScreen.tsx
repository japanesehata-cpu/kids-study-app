import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { BigButton } from '../lib/BigButton'
import { loadSave } from '../state/save'
import { AnimalArt } from '../view/AnimalArt'
import { PictureArt } from '../view/PictureArt'
import type { Place } from '../view/LetterZoo'
import { loadPictures, placeStyle } from '../view/pictures'
import { S } from '../view/strings'
import { Restart } from './Restart'
import { loadVoices } from '../view/voice'

export function StartScreen({ onOpen }: { onOpen: (place: Place) => void }) {
  useEffect(() => {
    loadPictures()
    loadVoices()
  }, [])
  const [best] = useState(() => loadSave().best)
  return (
    <div className="screen start">
      <span className="start-place" style={placeStyle('garden')} aria-hidden="true" />
      <h1>
        <span className="start-moji">{[...'もじもじ'].map((letter, i) => <span key={i} style={{ animationDelay: `${i * 0.25}s` }}>{letter}</span>)}</span>
        <span className="start-zoo-name">どうぶつえん</span>
      </h1>
      <BigButton className="start-play" label={S.play} onClick={() => onOpen('explore')}>
        <span className="start-animals">
          {(['rabbit', 'cat', 'bear'] as const).map((animal, i) => (
            <motion.span key={animal} animate={{ y: [0, -14, 0, 0], scaleY: [1, 1.04, 0.96, 1] }} transition={{ duration: 0.8, delay: 0.6 + i * 0.5, repeat: Infinity, repeatDelay: 2.2, ease: 'easeInOut' }}>
              <AnimalArt animal={animal} />
            </motion.span>
          ))}
        </span>
        <span className="start-label">{S.play}</span>
      </BigButton>
      {best > 0 && <p className="start-best"><i><PictureArt name="crown" emoji="👑" /></i>{S.best(best)}</p>}
      <BigButton className="start-zoo" onClick={() => onOpen('zoo')}>{S.zoo}</BigButton>
      <Restart onStart={() => onOpen('explore')} />
      <small className="start-credit">{S.voiceCredit}</small>
    </div>
  )
}
