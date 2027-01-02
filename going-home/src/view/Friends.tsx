import { motion } from 'framer-motion'
import { useState } from 'react'
import { usePress } from '../lib/usePress'
import { FRIENDS, type Friend } from '../rules/gifts'
import { PictureArt } from './PictureArt'
import { FRIEND_EMOJI } from './pictures'
import { playFriend } from './sounds'
import { FRIEND_NAMES } from './strings'

/** Where they stand once they have come, in the order of coming: in front of the house first. */
const SLOTS = [344, 320, 296, 272, 248, 226, 8, 30, 52, 74, 92]
const units = (n: number) => `calc(var(--u) * ${n})`

export const FriendArt = ({ friend }: { friend: Friend }) => <PictureArt name={`friend-${friend}`} emoji={FRIEND_EMOJI[friend]} />

/** Everybody who has come, in front of the house. `joy` makes all of them hop whenever it grows. */
export function Friends({ friends, joy = 0, touch = true }: { friends: readonly Friend[]; joy?: number; touch?: boolean }) {
  return friends.map((friend, i) => (
    <span key={friend} className="friend" style={{ left: units(SLOTS[FRIENDS.indexOf(friend)]), animationDelay: `${-i * 0.7}s` }}>
      {touch ? <Hopping friend={friend} joy={joy} /> : <FriendArt friend={friend} />}
    </span>
  ))
}

/** Hops when touched. */
export function Hopping({ friend, joy = 0 }: { friend: Friend; joy?: number }) {
  const [touches, setTouches] = useState(0)
  const press = usePress(() => {
    setTouches((n) => n + 1)
    playFriend(FRIENDS.indexOf(friend))
  })
  const hops = touches + joy
  return (
    <button type="button" className="friend-touch" aria-label={FRIEND_NAMES[friend]} {...press}>
      <motion.span key={hops} className="friend-body" animate={hops > 0 ? { y: [0, '-24%', 0, '-14%', 0], rotate: [0, -5, 5, 0, 0] } : undefined} transition={{ duration: 0.75 }}>
        <FriendArt friend={friend} />
      </motion.span>
    </button>
  )
}
