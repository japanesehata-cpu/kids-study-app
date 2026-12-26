import { useEffect } from 'react'
import { BigButton } from '../lib/BigButton'
import { RIGHT, UP } from '../rules/walk'
import { CardArt } from '../view/CardArt'
import { Cat } from '../view/Cat'
import type { Place } from '../view/CatErrand'
import { loadPictures, placeStyle } from '../view/pictures'
import { S } from '../view/strings'
import { loadVoice } from '../view/voice'
import { Restart } from './Restart'

export function StartScreen({ onOpen }: { onOpen: (place: Place) => void }) {
  useEffect(() => {
    loadPictures()
    loadVoice()
  }, [])
  return (
    <div className="screen start">
      <span className="start-place" style={placeStyle('meadow')} aria-hidden="true" />
      <h1>
        <span className="start-whose">{[...'こねこの'].map((letter, i) => <span key={i}>{letter}</span>)}</span>
        <span className="start-name">おつかい まほう</span>
      </h1>
      <BigButton className="start-play" label={S.play} onClick={() => onOpen('errand')}>
        <span className="start-scene" aria-hidden="true">
          <span className="start-card left"><CardArt card={{ side: RIGHT, steps: 3 }} /></span>
          <span className="start-cat"><Cat pose="hop" /></span>
          <span className="start-card right"><CardArt card={{ side: UP, steps: 2 }} /></span>
        </span>
        <span className="start-label">{S.play}</span>
      </BigButton>
      <BigButton className="start-town" onClick={() => onOpen('town')}>{S.town}</BigButton>
      <Restart onStart={() => onOpen('errand')} />
      <small className="start-credit">{S.voiceCredit}</small>
    </div>
  )
}
