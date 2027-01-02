import { motion, useReducedMotion } from 'framer-motion'
import { useEffect, useState, type ReactNode } from 'react'
import { usePress } from '../lib/usePress'
import { friendsAt, isNewAt, type Friend } from '../rules/friends'
import type { Dress } from '../state/save'
import { DressArt } from './DressArt'
import { Petals } from './Petals'
import { PictureArt } from './PictureArt'
import { playArrival, playGift, playSpin } from './sounds'
import { FRIEND_NAMES, S, WEARER_NAMES } from './strings'
import { useLater } from './useLater'

const STAY_MS = 10000
const NEWS_MS = 4200
const GIFT_AFTER_MS = 4400
/** A waltz bar. */
const SWAY_S = 2.14

/** Everybody dances in her dress. `ball`: the how many-th one, which decides who comes.
 * `gift`: the yellow bottle is given. */
export function BallScene({ guests, ball, gift, onNext }: { guests: readonly Dress[]; ball: number; gift: boolean; onNext: () => void }) {
  const [given, setGiven] = useState(false)
  const isNew = isNewAt(ball)
  const [news, setNews] = useState(isNew)
  const friends = friendsAt(ball)
  useLater(STAY_MS, onNext, true)
  useLater(news ? NEWS_MS : null, () => setNews(false))
  useLater(gift && !given ? GIFT_AFTER_MS : null, () => {
    setGiven(true)
    playGift()
  })
  useEffect(() => (isNew ? playArrival() : playSpin()), [isNew])
  return (
    <motion.div className="ball" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.6 }}>
      {guests.map(({ wearer, colors }, i) => (
        <Dancer key={wearer} className={`dancer place-${i}`} name={WEARER_NAMES[wearer]} at={i}>
          <DressArt wearer={wearer} colors={colors} />
        </Dancer>
      ))}
      <div className="friends">
        {friends.map((friend, i) => (
          <FriendDancer key={friend} friend={friend} at={i} coming={isNew && i === 0} />
        ))}
      </div>
      <Petals lasting />
      {isNew && (
        <motion.p className="ball-news" initial={{ opacity: 0, scale: 0.6 }} animate={news ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.9 }} transition={{ type: 'spring', stiffness: 260, damping: 16, delay: news ? 0.7 : 0 }}>
          {S.came(FRIEND_NAMES[friends[0]])}
        </motion.p>
      )}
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

/** The newest walks in to the middle; the others stand to both sides by turns. */
function FriendDancer({ friend, at, coming }: { friend: Friend; at: number; coming: boolean }) {
  const calm = useReducedMotion()
  return (
    <motion.span
      className={`friend friend-${at}`} initial={coming ? (calm ? { opacity: 0 } : { x: '-420%', y: '0%' }) : false}
      animate={coming ? (calm ? { opacity: 1 } : { x: '0%', y: ['0%', '-9%', '0%', '-9%', '0%', '-9%', '0%', '-9%', '0%'] }) : undefined} transition={{ duration: 1.7, ease: 'easeOut' }}
    >
      <Dancer className={`friend-body${coming ? ' new' : ''}`} name={FRIEND_NAMES[friend]} at={at}>
        <PictureArt name={`friend-${friend}`} emoji="🧚" />
      </Dancer>
    </motion.span>
  )
}

/** Sways in waltz time, every second one the other way round, and turns when she is touched. */
function Dancer({ className, name, at, children }: { className: string; name: string; at: number; children: ReactNode }) {
  const [turns, setTurns] = useState(0)
  const calm = useReducedMotion()
  const press = usePress(() => {
    playSpin()
    setTurns((n) => n + 1)
  })
  const side = at % 2 ? 1 : -1
  return (
    <button type="button" className={className} aria-label={name} {...press}>
      <motion.span className="sway" animate={calm ? undefined : { x: [`${-5 * side}%`, `${5 * side}%`, `${-5 * side}%`], rotate: [-3 * side, 3 * side, -3 * side], y: ['0%', '-2%', '0%', '-2%', '0%'] }} transition={{ duration: SWAY_S, repeat: Infinity, ease: 'easeInOut' }}>
        <motion.span className="mood" animate={{ rotateY: calm ? 0 : turns * 360 }} transition={{ duration: 0.9, ease: 'easeInOut' }}>
          {children}
        </motion.span>
      </motion.span>
    </button>
  )
}
