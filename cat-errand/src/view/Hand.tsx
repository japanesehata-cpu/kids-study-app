import { motion } from 'framer-motion'
import type { Round } from '../rules/round'
import { CardArt } from './CardArt'
import { IconArt } from './IconArt'
import { S, cardName } from './strings'

/** The cards of the round. One that is in the row leaves its place here free. */
export function Hand({ round, hint, guide, onLay }: { round: Round; hint: number | null; guide: number | null; onLay: (card: number) => void }) {
  return (
    <div className="hand" role="group" aria-label={S.hand} data-count={round.hand.length}>
      {round.hand.map((card, i) => (
        <span key={i} className={`hand-place${hint === i ? ' hint' : ''}`}>
          {!round.slots.includes(i) && (
            <motion.button
              type="button" className="card" layoutId={`card-${i}`} data-card={i} aria-label={cardName(card)}
              onPointerDown={() => onLay(i)} onClick={(e) => e.detail === 0 && onLay(i)} transition={{ duration: 0.18 }}
            >
              <CardArt card={card} />
            </motion.button>
          )}
          {guide === i && <GuideHand />}
        </span>
      ))}
    </div>
  )
}

/** Shows where to touch. It never takes a touch itself. */
export const GuideHand = () => (
  <span className="guide-hand">
    <IconArt icon="hand" />
  </span>
)
