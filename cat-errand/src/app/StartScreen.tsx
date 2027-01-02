import { useEffect, useState } from 'react'
import { BigButton } from '../lib/BigButton'
import { DOWN, LEFT, RIGHT, UP } from '../rules/walk'
import { loadSave } from '../state/save'
import { CardArt } from '../view/CardArt'
import { Cat } from '../view/Cat'
import type { Place } from '../view/CatErrand'
import { PictureArt } from '../view/PictureArt'
import { loadPictures, placeStyle } from '../view/pictures'
import { S } from '../view/strings'
import { loadVoice } from '../view/voice'
import { Restart } from './Restart'

export function StartScreen({ onOpen }: { onOpen: (place: Place) => void }) {
  useEffect(() => {
    loadPictures()
    loadVoice()
  }, [])
  const [best] = useState(() => loadSave().best)
  return (
    <div className="screen start">
      <span className="start-place" style={placeStyle('meadow')} aria-hidden="true" />
      <h1>
        <span className="start-whose">{[...'こねこの'].map((letter, i) => <span key={i}>{letter}</span>)}</span>
        <span className="start-name">おつかい まほう</span>
      </h1>
      <BigButton className="start-play" label={S.play} onClick={() => onOpen('errand')}>
        <span className="start-scene" aria-hidden="true">
          {([[RIGHT, 3], [LEFT, 1], [UP, 2], [DOWN, 4]] as const).map(([side, steps]) => <span key={side} className="start-card"><CardArt card={{ side, steps }} /></span>)}
          <span className="start-cat"><Cat pose="hop" /></span>
        </span>
        <span className="start-label">{S.play}</span>
      </BigButton>
      {best > 0 && <p className="start-best"><i><PictureArt name="gift-crown" emoji="👑" /></i>{S.best(best)}</p>}
      <BigButton className="start-town" onClick={() => onOpen('town')}>{S.town}</BigButton>
      <Restart onStart={() => onOpen('errand')} />
      <small className="start-credit">{S.voiceCredit}</small>
    </div>
  )
}
