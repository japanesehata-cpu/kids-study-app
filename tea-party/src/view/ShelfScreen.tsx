import { motion } from 'framer-motion'
import { useState } from 'react'
import { BigButton } from '../lib/BigButton'
import type { Cake } from '../rules/cake'
import { PlateArt, PrincessArt } from './art'
import { CakeArt } from './CakeArt'
import { IconArt } from './IconArt'
import { PartyHeader } from './PartyHeader'
import { roomStyle } from './pictures'
import { S } from './strings'
import { Visitor } from './Visitor'

export function ShelfScreen({ cakes, onHome, onPlay }: { cakes: Cake[]; onHome: () => void; onPlay: () => void }) {
  const last = Math.max(0, cakes.length - 1)
  const [shown, setShown] = useState(last)
  const cake = cakes[shown]
  return (
    <div className="screen party shelf" style={roomStyle}>
      <PartyHeader onHome={onHome} />
      <motion.div key={shown} className="cake-scene" initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 220, damping: 18 }}>
        <div className="cake-guests">{cake?.guests.map((guest, i) => <Visitor key={i} guest={guest} />)}</div>
        {cake ? <CakeArt cake={cake} /> : <div className="cake no-cake"><PlateArt /></div>}
      </motion.div>
      <div className="shelf-buttons">
        <BigButton className={`icon shelf-arrow${shown === 0 ? ' gone' : ''}`} label={S.previousCake} onClick={() => setShown(Math.max(0, shown - 1))}>
          <IconArt icon="arrow" back />
        </BigButton>
        <BigButton className="shelf-play" label={S.play} onClick={onPlay}>
          <PrincessArt joy />
        </BigButton>
        <BigButton className={`icon shelf-arrow${shown === last ? ' gone' : ''}`} label={S.nextCake} onClick={() => setShown(Math.min(last, shown + 1))}>
          <IconArt icon="arrow" />
        </BigButton>
      </div>
    </div>
  )
}
