import { motion } from 'framer-motion'
import type { Friend } from '../rules/friends'
import type { Cover } from '../rules/rounds'
import { CoverArt } from './art'
import { FriendArt } from './FriendArt'
import { peek, type Spot } from './hiding'

/** Somebody who cannot wait, and looks out from behind a cover again and again. */
export function Peeking({ friend, cover, spot, delay }: { friend: Friend; cover: Cover; spot: Spot; delay: number }) {
  const low = peek(friend, cover, 1)
  const high = peek(friend, cover, 3)
  return (
    <span className="place" style={{ left: `${spot.x}%`, bottom: `${spot.y}%` }}>
      <span className="behind">
        <motion.span
          className="hider"
          initial={{ y: low.y, clipPath: low.clipPath }}
          animate={{ y: [low.y, high.y, high.y, low.y], clipPath: [low.clipPath, high.clipPath, high.clipPath, low.clipPath] }}
          transition={{ duration: 2.2, times: [0, 0.2, 0.75, 1], delay, repeat: Infinity, repeatDelay: 2.3, ease: 'easeInOut' }}
        >
          <FriendArt friend={friend} />
        </motion.span>
      </span>
      <span className="cover">
        <CoverArt cover={cover} />
      </span>
    </span>
  )
}
