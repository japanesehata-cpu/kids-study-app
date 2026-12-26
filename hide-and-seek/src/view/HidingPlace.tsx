import { motion } from 'framer-motion'
import { useEffect, useState, type ReactNode } from 'react'
import { usePress } from '../lib/usePress'
import type { Friend } from '../rules/friends'
import type { Cover, Part, Tint } from '../rules/rounds'
import { CoverArt } from './art'
import { FriendArt } from './FriendArt'
import { IN_FRONT, IN_THE_AIR, poseOf, type Shown, type Spot } from './hiding'
import { S } from './strings'
import { Visitor } from './Visitor'

const LEAP_MS = 260

interface Props {
  friend: Friend
  cover: Cover
  spot: Spot
  tint?: Tint | null
  part?: Part
  shown: Shown
  /** Jumps out, or stands in front to be seen before hiding. */
  out: boolean
  /** Counts the touches: every one makes it rustle. */
  rustles: number
  onTouch: () => void
  /** Lies in front. */
  children?: ReactNode
}

/** Something to hide behind, and somebody behind it. */
export function HidingPlace({ friend, cover, spot, tint, part = 'top', shown, out, rustles, onTouch, children }: Props) {
  const [stand, setStand] = useState<'behind' | 'air' | 'front'>(out ? 'front' : 'behind')
  // Up behind the cover first and only then down in front of it, or the friend would come
  // straight through.
  if (out && stand === 'behind') setStand('air')
  if (!out && stand !== 'behind') setStand('behind')
  useEffect(() => {
    if (stand !== 'air') return
    const timer = setTimeout(() => setStand('front'), LEAP_MS)
    return () => clearTimeout(timer)
  }, [stand])

  const press = usePress(onTouch)
  const pose = stand === 'air' ? IN_THE_AIR : stand === 'front' ? IN_FRONT : poseOf(friend, cover, shown, part)
  return (
    <div className="place" style={{ left: `${spot.x}%`, bottom: `${spot.y}%` }}>
      <span className={`behind${stand === 'front' ? ' in-front' : part === 'tail' && shown === 1 ? ' tail-out' : ''}`}>
        <motion.span
          className="hider"
          initial={false}
          animate={{ ...pose }}
          transition={stand === 'air' ? { duration: LEAP_MS / 1000, ease: 'easeOut' } : stand === 'front' ? { type: 'spring', stiffness: 300, damping: 17 } : { duration: 0.45, ease: 'easeInOut' }}
        >
          {stand === 'front' ? <Visitor friend={friend} tint={tint} /> : <FriendArt friend={friend} tint={tint} />}
        </motion.span>
      </span>
      <button type="button" className="plain-button cover" aria-label={S.place} data-guide="place" {...press}>
        <motion.span key={rustles} className="cover-body" animate={rustles > 0 ? { rotate: [0, -4, 4, -3, 2, 0], scaleX: [1, 1.04, 0.97, 1.03, 1] } : {}} transition={{ duration: 0.5 }}>
          <CoverArt cover={cover} />
        </motion.span>
      </button>
      {children}
    </div>
  )
}
