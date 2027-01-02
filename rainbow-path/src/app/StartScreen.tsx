import { useEffect, useState } from 'react'
import { BigButton } from '../lib/BigButton'
import { loadSave } from '../state/save'
import { PieceArt } from '../view/PieceArt'
import { PictureArt } from '../view/PictureArt'
import type { Place } from '../view/RainbowPath'
import { Unicorn } from '../view/Unicorn'
import { loadPictures, skyStyle } from '../view/pictures'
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
      <span className="start-place" style={skyStyle} aria-hidden="true" />
      <h1>
        <span className="start-rainbow">{[...'にじの'].map((letter, i) => <span key={i}>{letter}</span>)}</span>
        <span className="start-name">みちづくり</span>
      </h1>
      <BigButton className="start-play" label={S.play} onClick={() => onOpen('road')}>
        <span className="start-scene" aria-hidden="true">
          <span className="start-road">{Array.from({ length: 16 }, (_, i) => i).map((i) => <PieceArt key={i} shape="straight" turn={1} />)}</span>
          <span className="start-castle"><PictureArt name="castle" emoji="🏰" /></span>
          <span className="start-unicorn"><Unicorn mane="pink" pose="run" /></span>
        </span>
        <span className="start-label">{S.play}</span>
      </BigButton>
      {best > 0 && <p className="start-best"><i><PictureArt name="crown" emoji="👑" /></i>{S.best(best)}</p>}
      <BigButton className="start-islands" onClick={() => onOpen('island')}>{S.islands}</BigButton>
      <Restart onStart={() => onOpen('road')} />
      <small className="start-credit">{S.voiceCredit}</small>
    </div>
  )
}
