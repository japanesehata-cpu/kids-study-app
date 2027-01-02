import { motion } from 'framer-motion'
import type { CSSProperties } from 'react'
import { partsOf, type Wish } from '../rules/orders'
import type { Wearer } from '../rules/people'
import type { DressColors } from '../state/save'
import { DRESS, MIDDLE } from './boxes'
import { DressArt } from './DressArt'
import { S } from './strings'

/** The dress she would like, without her face: it is about the dress. */
export function WishCard({ wearer, wish, done }: { wearer: Wearer; wish: Wish; done: DressColors | null }) {
  const parts = partsOf(wish)
  const colors: DressColors = done ?? Object.fromEntries(parts.filter((part) => wish[part] !== '?').map((part) => [part, wish[part]]))
  // The whole person, moved and enlarged until just the dress fills the card.
  const crop: CSSProperties = { width: `${10000 / DRESS.width}%`, left: `${(-100 * DRESS.left) / DRESS.width}%`, top: `${(-100 * DRESS.top) / DRESS.height}%`, height: `${10000 / DRESS.height}%` }
  return (
    <motion.span className="wish-card" role="img" aria-label={S.wish} initial={{ scale: 0, rotate: -14 }} animate={{ scale: 1, rotate: -4 }} transition={{ type: 'spring', stiffness: 260, damping: 18, delay: 0.5 }}>
      <span className="wish-window">
        <span className="wish-crop" style={crop}>
          <DressArt wearer={wearer} colors={colors} />
          {!done && parts.filter((part) => wish[part] === '?').map((part) => (
            <b key={part} className="question" style={{ left: `${MIDDLE[part].left}%`, top: `${MIDDLE[part].top}%` }}>？</b>
          ))}
        </span>
      </span>
    </motion.span>
  )
}
