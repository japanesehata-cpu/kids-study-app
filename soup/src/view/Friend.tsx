import { motion } from 'framer-motion'
import type { Friend as FriendData } from '../rules/friends'
import { lookOf } from '../rules/look'
import { FriendArt } from './FriendArt'
import type { Joy } from './useJoy'

export function Friend({ friend, controls }: { friend: FriendData; controls: Joy['controls'] }) {
  return (
    <motion.span className="soup-friend-art" animate={controls}>
      <FriendArt species={friend.species} look={lookOf(friend.ingredients)} />
    </motion.span>
  )
}
