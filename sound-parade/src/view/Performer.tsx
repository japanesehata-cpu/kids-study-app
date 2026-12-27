import { motion, useAnimationControls } from 'framer-motion'
import { useEffect, useState } from 'react'
import { useTouch } from '../lib/useTouch'
import { MANNERS, type Friend, type Instrument } from '../rules/members'
import { EIGHTH_SECONDS, TURN, hopsOf } from '../rules/score'
import { InstrumentArt } from './art'
import { FriendArt } from './FriendArt'
import { IconArt } from './IconArt'

/** One hop for every note, as long as the friend's turn. */
function hopping(friend: Friend) {
  const beats = hopsOf(friend)
  const high = beats.length === 1 ? 30 : 20
  const y: string[] = ['0%']
  const times: number[] = [0]
  beats.forEach((beat, i) => {
    // Up for half the way to the next note, but a slow one does not hang in the air.
    const long = Math.min(2, (beats[i + 1] ?? TURN) - beat)
    if (beat > 0) {
      y.push('0%')
      times.push(beat / TURN)
    }
    y.push(`-${high}%`, '0%')
    times.push((beat + long * 0.45) / TURN, (beat + long * 0.94) / TURN)
  })
  return { y: [...y, '0%'], transition: { duration: TURN * EIGHTH_SECONDS, times: [...times, 1], ease: 'easeInOut' as const } }
}

interface Props {
  friend: Friend
  /** `null`: the hands are still empty. */
  instrument: Instrument | null
  /** Hops whenever one of these grows: its turn in the parade, and its coming into the row. */
  cue: number
  entry?: number
  label: string
  onTouch: () => void
  chosen?: boolean
  /** Hops on and on, to be noticed. */
  waving?: boolean
}

/** One of the row. */
export function Performer({ friend, instrument, cue, entry = 0, label, onTouch, chosen = false, waving = false }: Props) {
  const controls = useAnimationControls()
  const [touches, setTouches] = useState(0)
  // The cue falls back to zero when the turn is over, which is nothing to hop for.
  const [seen, setSeen] = useState({ cue, entry })
  if (cue > seen.cue || entry > seen.entry) setSeen({ cue: Math.max(cue, seen.cue), entry: Math.max(entry, seen.entry) })
  const hops = `${seen.cue}-${seen.entry}-${touches}`
  const still = hops === '0-0-0'
  useEffect(() => {
    if (!still) void controls.start(hopping(friend))
  }, [hops, still, friend, controls])
  const touch = useTouch(() => {
    setTouches((n) => n + 1)
    onTouch()
  })
  return (
    <button type="button" className={`plain-button performer ${MANNERS[friend].size}${chosen ? ' chosen' : ''}`} aria-label={label} {...touch}>
      <span className={waving ? 'waving' : undefined}>
        <motion.span className="performer-body" animate={controls}>
          <FriendArt friend={friend} />
          {instrument ? (
            <span className={`held ${instrument}`}>
              <InstrumentArt instrument={instrument} />
            </span>
          ) : (
            <span className="held nothing">
              <IconArt icon="sparkle" />
            </span>
          )}
        </motion.span>
      </span>
      {!still && instrument && <RisingNotes key={hops} count={hopsOf(friend).length} />}
    </button>
  )
}

/** As many as there are to be heard. */
function RisingNotes({ count }: { count: number }) {
  return (
    <span className="rising" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <motion.span
          key={i} initial={{ opacity: 0, y: 0, scale: 0.5 }} animate={{ opacity: [0, 1, 1, 0], y: -46, x: (i - (count - 1) / 2) * 17, scale: 1 }}
          transition={{ duration: 0.9, delay: (i * TURN * EIGHTH_SECONDS) / Math.max(2, count) }}
        >
          <IconArt icon="note" />
        </motion.span>
      ))}
    </span>
  )
}
