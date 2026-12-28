import type { ReactNode } from 'react'
import { motion } from 'framer-motion'
import { cardsOf, type Round } from '../rules/round'
import type { Card } from '../rules/walk'
import { CardArt } from './CardArt'
import { GuideHand } from './Hand'
import { S, cardName, timesName } from './strings'

interface Props {
  round: Round
  /** The place whose card is being used, and which time round the ring. */
  active: number | null
  lap: number
  /** Where the last walk went wrong, and which time round the ring. */
  mark: { place: number; lap: number } | null
  hint: number | null
  /** Where the hand points. */
  guide: number | null
  /** Counts the touches for which there was no room. */
  full: number
  onTake: (place: number) => void
  children: ReactNode
}

/** The places for the cards, from left to right, and the button that begins. */
export function SpellRow({ round, active, lap, mark, hint, guide, full, onTake, children }: Props) {
  const { ring } = round
  const cards = cardsOf(round)
  const places = cards.map((card, i) => {
    // From the second time round on, it is the copy that is being used.
    const state = `${active === i && lap < 2 ? ' active' : ''}${mark?.place === i ? ' marked' : ''}${hint === i ? ' hint' : ''}`
    return (
      <span key={i} className={`place-for-card${state}`} data-place={i}>
        {card ? (
          <motion.button
            type="button" className="card" layoutId={`card-${round.slots[i]}`} aria-label={`${S.row} ${cardName(card)}`}
            onPointerDown={() => onTake(i)} onClick={(e) => e.detail === 0 && onTake(i)} transition={{ duration: 0.18 }}
          >
            <CardArt card={card} />
          </motion.button>
        ) : (
          <span className="empty" role="img" aria-label={S.empty}>{i + 1}</span>
        )}
        {mark?.place === i && <span className="mark" aria-hidden="true">!</span>}
        {guide === i && <GuideHand />}
      </span>
    )
  })
  const end = ring ? ring.from + ring.size : 0
  return (
    <div className="spell" data-shake={full > 0 ? full % 2 : undefined}>
      <div className="spell-row" role="group" aria-label={S.row}>
        {ring ? (
          <>
            {places.slice(0, ring.from)}
            <span className="ring" role="group" aria-label={timesName(ring.times)}>
              <Lap n={1} now={lap} />
              <span className="ring-row">{places.slice(ring.from, end)}</span>
              {Array.from({ length: ring.times - 1 }, (_, again) => again + 2).map((n) => (
                <span key={n} className="ring-row again">
                  <Lap n={n} now={lap} />
                  {cards.slice(ring.from, end).map((card, i) => {
                    const place = ring.from + i
                    const state = `${active === place && lap === n ? ' active' : ''}${mark?.place === place && mark.lap === n ? ' marked' : ''}`
                    return <Copy key={place} card={card} state={state} late={(n - 1) * 0.12} />
                  })}
                </span>
              ))}
            </span>
            {places.slice(end)}
          </>
        ) : places}
      </div>
      {children}
    </div>
  )
}

const Lap = ({ n, now }: { n: number; now: number }) => <span className={`lap${n === now ? ' now' : ''}`}><b>{n}</b>{S.lap}</span>

/** What comes again: the card above, seen once more. It falls from there when that is laid. */
const Copy = ({ card, state, late }: { card: Card | null; state: string; late: number }) => (
  <span className={`copy${state}`} aria-hidden="true">
    {card && (
      <motion.span className="copy-card" initial={{ y: '-90%', opacity: 0 }} animate={{ y: '0%', opacity: 1 }} transition={{ duration: 0.28, delay: late }}>
        <CardArt card={card} />
      </motion.span>
    )}
  </span>
)
