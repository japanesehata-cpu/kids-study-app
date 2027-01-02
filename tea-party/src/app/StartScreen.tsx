import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { BigButton } from '../lib/BigButton'
import { fromCake, type Cake } from '../rules/cake'
import { loadSave } from '../state/save'
import { CakeBase, PrincessArt } from '../view/art'
import { CakeArt } from '../view/CakeArt'
import { GuestArt } from '../view/GuestArt'
import { loadPictures } from '../view/pictures'
import { Room } from '../view/Room'
import { S } from '../view/strings'
import { Restart } from './Restart'
import type { Place } from '../view/TeaParty'
import '../view/tea-party.css'
import { loadVoice } from '../view/voice'

const TITLE = S.app.split(' ')
/** Until she has made one herself. */
const FIRST_CAKE: Cake = {
  guests: [],
  color: 'pink',
  toppings: [
    ...([['strawberry', 0.5, 0.08], ['cream', 0.35, 0.09], ['cream', 0.65, 0.09], ['strawberry', 0.36, 0.56], ['blueberry', 0.64, 0.56]] as const).map(([id, x, y]) => ({ id, ...fromCake(x, y) })),
    { id: 'teapot', x: 0.13, y: 0.82 },
    { id: 'teacup', x: 0.86, y: 0.84 },
  ],
}

export function StartScreen({ onOpen }: { onOpen: (place: Place) => void }) {
  useEffect(() => {
    loadPictures()
    loadVoice()
  }, [])
  /** The newest cake, and who came for it: they wait here for the next party. */
  const [cake] = useState(() => loadSave().cakes.at(-1) ?? FIRST_CAKE)
  return (
    <div className="screen start">
      <h1 aria-label={S.app}>
        <span className="start-whose">{TITLE[0]}</span>
        <span className="start-name">{[...TITLE[1]].map((letter, i) => <span key={i}>{letter}</span>)}</span>
      </h1>
      <div className="cake-place">
        <Room className="cake-room" />
        <BigButton className="start-play" label={S.play} onClick={() => onOpen('party')}>
          <span className="cake-scene" aria-hidden="true">
            <span className="cake-guests">
              <span className="cake-guest">{cake.guests[0] && <GuestArt guest={cake.guests[0]} />}</span>
              <span className="cake-guest">
                <motion.span animate={{ y: [0, -7, 0], rotate: [-1.5, 1.5, -1.5] }} transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}>
                  <PrincessArt joy />
                </motion.span>
              </span>
              <span className="cake-guest">{cake.guests[2] && <GuestArt guest={cake.guests[2]} />}</span>
            </span>
            <CakeArt cake={cake} />
          </span>
          <span className="start-label">{S.play}</span>
        </BigButton>
      </div>
      <BigButton className="start-shelf" label={S.shelf} onClick={() => onOpen('shelf')}>
        <CakeBase color="pink" />
      </BigButton>
      <Restart onStart={() => onOpen('party')} />
      <small className="start-credit">{S.voiceCredit}</small>
    </div>
  )
}
