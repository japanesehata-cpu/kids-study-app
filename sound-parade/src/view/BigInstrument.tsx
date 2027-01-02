import { motion } from 'framer-motion'
import { useTouch } from '../lib/useTouch'
import type { Instrument } from '../rules/members'
import { InstrumentArt } from './art'
import { INSTRUMENT_NAMES } from './strings'

interface Props {
  instrument: Instrument
  /** Not the child's turn. */
  away: boolean
  /** All the hits so far: it gives a little at each. */
  touches: number
  onHit: () => void
}

/** The child's own: comes up when it is the child's turn. */
export function BigInstrument({ instrument, away, touches, onHit }: Props) {
  const touch = useTouch(onHit)
  return (
    <div className="tray wagon">
      <button type="button" className={`plain-button big-instrument${away ? ' away' : ''}`} aria-label={INSTRUMENT_NAMES[instrument]} disabled={away} {...touch}>
        <motion.span key={touches} className="big-instrument-body" initial={false} animate={touches > 0 ? { scale: [0.88, 1.06, 1] } : {}} transition={{ duration: 0.2 }}>
          <InstrumentArt instrument={instrument} />
        </motion.span>
      </button>
    </div>
  )
}
