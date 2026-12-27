import { motion } from 'framer-motion'
import type { CSSProperties } from 'react'
import type { Friend, Gift } from '../rules/town'
import type { Field } from '../rules/walk'
import { FriendArt } from './FriendArt'
import { GiftArt } from './GiftArt'
import { IconArt } from './IconArt'
import { PictureArt } from './PictureArt'
import { Walker } from './Walker'
import { fieldPlace, meeting, standSpot } from './geometry'
import type { Walking } from './useWalk'

interface Props {
  field: Field
  friend: Friend
  gifts: Gift[]
  walking: Walking | null
  /** Where the last walk went, if it did not arrive. */
  trail: number[]
}

export function FieldArt({ field, friend, gifts, walking, trail }: Props) {
  const { cols, rows, items, ponds, rocks, goal } = field
  const taken = walking?.taken ?? []
  const met = walking?.phase === 'give' || walking?.phase === 'flight'
  const calls = walking?.phase === 'stop' && walking.run.end === 'passed'
  const asks = calls || (walking?.phase === 'stop' && walking.run.end === 'missing')
  const at = (cell: number): CSSProperties => fieldPlace(field, standSpot(field, cell))
  return (
    <div className="field" style={{ '--cols': cols, '--rows': rows } as CSSProperties} data-cols={cols}>
      <div className="lawn" aria-hidden="true">
        {Array.from({ length: cols * rows }, (_, cell) => (
          <span key={cell} className="tile" data-cell={cell} data-shade={(cell + (cols % 2 ? 0 : Math.floor(cell / cols))) % 2}>
            {trail.includes(cell) && <Paw />}
          </span>
        ))}
      </div>
      {ponds.map((cell) => (
        <span key={cell} className="thing pond" style={at(cell)}><PictureArt name="pond" emoji="💧" /></span>
      ))}
      {rocks.map((cell) => (
        <span key={cell} className="thing rock" style={at(cell)}><PictureArt name="rock" emoji="🪨" /></span>
      ))}
      {items.map((cell, i) => (
        <span key={cell} className={`thing item${taken.includes(cell) ? ' taken' : ''}`} style={{ ...at(cell), '--late': `${i * 0.7}s` } as CSSProperties}>
          <GiftArt gift={gifts[i]} />
        </span>
      ))}
      <motion.span className={`thing host${asks ? ' asks' : ''}`} style={at(goal)} initial={false} animate={{ x: met ? `${meeting(field, goal)[1] * 100}%` : '0%', y: met ? ['0%', '-14%', '0%', '-14%', '0%'] : '0%' }} transition={met ? { duration: 1.1, x: { duration: 0.25 } } : { duration: 0 }}>
        <FriendArt friend={friend} />
        {calls && <span className="mark call">!</span>}
      </motion.span>
      <Walker field={field} walking={walking} carried={gifts.filter((_, i) => taken.includes(items[i]))} />
      {met && gifts.map((gift, i) => (
        <motion.span
          key={gift} className="thing handed" style={{ ...at(goal), '--n': i, '--of': gifts.length } as CSSProperties}
          initial={{ y: '20%', x: '-90%', scale: 0.7 }} animate={{ y: '-150%', x: '0%', scale: 1 }} transition={{ type: 'spring', stiffness: 130, damping: 14, delay: 0.2 + i * 0.15 }}
        >
          <GiftArt gift={gift} />
        </motion.span>
      ))}
      {walking?.phase === 'give' && Array.from({ length: 7 }, (_, i) => (
        <motion.span
          key={i} className="thing love" style={at(goal)} initial={{ opacity: 0, scale: 0.3 }}
          animate={{ x: `${(i - 3) * 75}%`, y: ['-120%', `${-330 - (i % 3) * 70}%`], opacity: [0, 1, 1, 0], scale: 1 }} transition={{ duration: 1.5, delay: 0.35 + (i % 4) * 0.12 }}
        >
          <IconArt icon="heart" />
        </motion.span>
      ))}
    </div>
  )
}

/** Drawn, not a picture: it only tints the grass. */
const Paw = () => (
  <svg className="paw" viewBox="0 0 40 40" aria-hidden="true">
    <ellipse cx="20" cy="26" rx="9.5" ry="8" />
    <ellipse cx="8.5" cy="17" rx="3.6" ry="4.6" />
    <ellipse cx="16" cy="10.5" rx="3.6" ry="4.8" />
    <ellipse cx="24" cy="10.5" rx="3.6" ry="4.8" />
    <ellipse cx="31.5" cy="17" rx="3.6" ry="4.6" />
  </svg>
)
