import { motion, useReducedMotion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { usePress } from '../lib/usePress'
import type { Dress } from '../state/save'
import { DressArt } from './DressArt'
import { Petals } from './Petals'
import { PictureArt } from './PictureArt'
import { playGift, playSpin } from './sounds'
import { WEARER_NAMES } from './strings'
import { useLater } from './useLater'

const STAY_MS = 10000
const GIFT_AFTER_MS = 2200

/** Everybody dances in her dress. `gift`: the yellow bottle is given. */
export function BallScene({ guests, gift, onNext }: { guests: readonly Dress[]; gift: boolean; onNext: () => void }) {
  const [given, setGiven] = useState(false)
  useLater(STAY_MS, onNext, true)
  useLater(gift && !given ? GIFT_AFTER_MS : null, () => {
    setGiven(true)
    playGift()
  })
  useEffect(() => playSpin(), [])
  return (
    <motion.div className="ball" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.6 }}>
      <Petals />
      {guests.map((guest, i) => (
        <Dancer key={guest.wearer} guest={guest} at={i} />
      ))}
      {given && (
        <motion.span className="gift" initial={{ scale: 0, y: '60%' }} animate={{ scale: [0, 1.15, 1], y: ['60%', '-10%', '0%'] }} transition={{ duration: 0.7 }}>
          <motion.span animate={{ rotate: [-4, 4, -4] }} transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}>
            <PictureArt name="bottle-yellow" emoji="🟡" />
          </motion.span>
        </motion.span>
      )}
    </motion.div>
  )
}

/** Sways in waltz time, every second one the other way round, and turns when she is touched. */
function Dancer({ guest: { wearer, colors }, at }: { guest: Dress; at: number }) {
  const [turns, setTurns] = useState(0)
  const calm = useReducedMotion()
  const press = usePress(() => {
    playSpin()
    setTurns((n) => n + 1)
  })
  const side = at % 2 ? 1 : -1
  return (
    <button type="button" className={`dancer place-${at}`} aria-label={WEARER_NAMES[wearer]} {...press}>
      <motion.span className="sway" animate={calm ? undefined : { x: [`${-5 * side}%`, `${5 * side}%`, `${-5 * side}%`], rotate: [-3 * side, 3 * side, -3 * side], y: ['0%', '-2%', '0%', '-2%', '0%'] }} transition={{ duration: 2.14, repeat: Infinity, ease: 'easeInOut' }}>
        <motion.span className="mood" animate={{ rotateY: calm ? 0 : turns * 360 }} transition={{ duration: 0.9, ease: 'easeInOut' }}>
          <DressArt wearer={wearer} colors={colors} />
        </motion.span>
      </motion.span>
    </button>
  )
}
