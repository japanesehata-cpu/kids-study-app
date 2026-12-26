import type { ReactNode } from 'react'
import { motion } from 'framer-motion'
import { cardsOf, type Round } from '../rules/round'
import { CardArt } from './CardArt'
import { S, cardName, timesName } from './strings'

interface Props {
  round: Round
  /** The place whose card is being used, and which time round the ring. */
  active: number | null
  lap: number
  /** Where the last walk went wrong. */
  mark: number | null
  hint: number | null
  /** Counts the touches for which there was no room. */
  full: number
  onTake: (place: number) => void
  children: ReactNode
}

/** The places for the cards, from left to right, and the button that begins. */
export function SpellRow({ round, active, lap, mark, hint, full, onTake, children }: Props) {
  const { ring } = round
  const places = cardsOf(round).map((card, i) => {
    const state = `${active === i ? ' active' : ''}${mark === i ? ' marked' : ''}${hint === i ? ' hint' : ''}`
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
        {mark === i && <span className="mark" aria-hidden="true">!</span>}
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
              <span className="ring-times">
                <LoopArt />
                {timesName(ring.times)}
                <span className="ring-laps">{Array.from({ length: ring.times }, (_, i) => <i key={i} className={i < lap ? 'done' : ''} />)}</span>
              </span>
              {places.slice(ring.from, end)}
            </span>
            {places.slice(end)}
          </>
        ) : places}
      </div>
      {children}
    </div>
  )
}

const LoopArt = () => (
  <svg viewBox="0 0 24 24" className="loop-art" aria-hidden="true">
    <path d="M19 12 A7.5 7.5 0 1 1 15.5 5.6" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" />
    <path d="M13.2 1.2 L21.2 5.4 L14 10.6 Z" fill="currentColor" />
  </svg>
)
