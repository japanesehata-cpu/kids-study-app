import { motion } from 'framer-motion'
import { useState } from 'react'
import { BigButton } from '../lib/BigButton'
import type { Cake } from '../rules/cake'
import { Room } from './Room'
import { PlateArt, PrincessArt } from './art'
import { CakeArt } from './CakeArt'
import { Celebration, CheerHearts } from './Celebration'
import { CELEBRATED_MS, CHEERS } from './cheers'
import { IconArt } from './IconArt'
import { PartyHeader } from './PartyHeader'
import { S } from './strings'
import { useDelay } from './useDelay'
import { Visitor } from './Visitor'

/** `fresh`: the newest cake has just been finished, and its guests are delighted. */
export function ShelfScreen({ cakes, fresh, onHome, onPlay }: { cakes: Cake[]; fresh: boolean; onHome: () => void; onPlay: () => void }) {
  const last = Math.max(0, cakes.length - 1)
  const [shown, setShown] = useState(last)
  const [celebrating, setCelebrating] = useState(fresh)
  const celebrated = useDelay(celebrating, CELEBRATED_MS)
  const cake = cakes[shown]
  const show = (next: number) => {
    setCelebrating(false)
    setShown(next)
  }
  return (
    <div className="screen party shelf">
      <PartyHeader onHome={onHome} />
      <div className="cake-place">
        <Room className="cake-room" />
        <motion.div key={shown} className="cake-scene" initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 220, damping: 18 }}>
          <div className="cake-guests">
            {cake?.guests.map((guest, i) => (
              <span key={i} className="cake-guest">
                <Visitor guest={guest} cheers={celebrating ? CHEERS[i] : undefined} />
                {celebrating && <CheerHearts seat={i} />}
              </span>
            ))}
          </div>
          {cake ? <CakeArt cake={cake} /> : <div className="cake-table no-cake"><PlateArt /></div>}
          {celebrating && <Celebration />}
        </motion.div>
      </div>
      <div className={`shelf-buttons${celebrating && !celebrated ? ' gone' : ''}`}>
        <BigButton className={`icon shelf-arrow${shown === 0 ? ' gone' : ''}`} label={S.previousCake} onClick={() => show(Math.max(0, shown - 1))}>
          <IconArt icon="arrow" back />
        </BigButton>
        <BigButton className="shelf-play" label={S.play} onClick={onPlay}>
          <PrincessArt joy />
        </BigButton>
        <BigButton className={`icon shelf-arrow${shown === last ? ' gone' : ''}`} label={S.nextCake} onClick={() => show(Math.min(last, shown + 1))}>
          <IconArt icon="arrow" />
        </BigButton>
      </div>
    </div>
  )
}
