import { motion } from 'framer-motion'
import { useState } from 'react'
import { usePress } from '../lib/usePress'
import type { Friend } from '../rules/friends'
import type { Tint } from '../rules/rounds'
import { ClothArt } from './art'
import { FriendArt } from './FriendArt'
import type { Spot } from './hiding'
import { S } from './strings'
import { Visitor } from './Visitor'

/** How dark the shadow is and how much colour shines through, step by step. */
const LOOKS = [[0.62, 0], [0.42, 0.4], [0.2, 0.75]]

interface Props {
  friend: Friend
  tint: Tint | null
  spot: Spot
  step: number
  /** Before anybody has come. */
  empty: boolean
  out: boolean
  rustles: number
  onTouch: () => void
}

/** A lit cloth with the shadow of whoever stands behind it. */
export function ShadowPlace({ friend, tint, spot, step, empty, out, rustles, onTouch }: Props) {
  const press = usePress(onTouch)
  const [dark, clear] = empty ? [0, 0] : LOOKS[step]
  const [wobble] = useState({ x: [0, 3, 0, -3, 0] })
  return (
    <div className="place" style={{ left: `${spot.x}%`, bottom: `${spot.y}%` }}>
      <button type="button" className="plain-button cloth" aria-label={S.place} data-guide="place" {...press}>
        <motion.span key={rustles} className="cover-body" animate={rustles > 0 ? { skewX: [0, -4, 4, -2, 0] } : {}} transition={{ duration: 0.5 }}>
          <ClothArt />
        </motion.span>
        {!out && (
          <motion.span className="cast" animate={wobble} transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}>
            <motion.span initial={{ opacity: 0 }} animate={{ opacity: clear }}><FriendArt friend={friend} tint={tint} /></motion.span>
            <motion.span initial={{ opacity: 0 }} animate={{ opacity: dark }}><FriendArt friend={friend} shadow /></motion.span>
          </motion.span>
        )}
      </button>
      {out && (
        <span className="behind in-front">
          <motion.span className="hider" initial={{ y: '-6%', scale: 0.85 }} animate={{ y: '4%', scale: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 14 }}>
            <Visitor friend={friend} tint={tint} />
          </motion.span>
        </span>
      )}
    </div>
  )
}
