import { motion } from 'framer-motion'
import { useEffect, useRef } from 'react'
import { usePress } from '../lib/usePress'
import type { Friend } from '../rules/friends'
import type { Tint } from '../rules/rounds'
import { FriendArt } from './FriendArt'
import { FRIEND_NAMES } from './strings'
import { useJoy } from './useJoy'

/** A friend who answers a touch in its own way, and does the same by itself `cheerAfter` ms. */
export function Visitor({ friend, tint, cheerAfter, onTouch }: { friend: Friend; tint?: Tint | null; cheerAfter?: number; onTouch?: () => void }) {
  const { controls, rejoice } = useJoy(friend)
  const cheer = useRef(rejoice)
  useEffect(() => {
    if (cheerAfter === undefined) return
    const timer = setTimeout(() => cheer.current(), cheerAfter)
    return () => clearTimeout(timer)
  }, [cheerAfter])
  const press = usePress(() => {
    rejoice()
    onTouch?.()
  })
  return (
    <button type="button" className="plain-button visitor" aria-label={FRIEND_NAMES[friend]} {...press}>
      <motion.span className="visitor-body" animate={controls}>
        <FriendArt friend={friend} tint={tint} />
      </motion.span>
    </button>
  )
}
