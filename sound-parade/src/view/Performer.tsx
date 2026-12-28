import { motion, useAnimationControls } from 'framer-motion'
import { useEffect, useState } from 'react'
import { useTouch } from '../lib/useTouch'
import { SIZES, type Member } from '../rules/members'
import { EIGHTH_SECONDS, TURN, beatsOf } from '../rules/score'
import { InstrumentArt } from './art'
import { FriendArt } from './FriendArt'
import { Marks } from './Marks'

/** One hop for every note, as long as the friend's turn. */
function hopping(count: number) {
  const beats = beatsOf(count)
  const high = count === 1 ? 30 : count < 5 ? 20 : 11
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
const HOP = { y: ['0%', '-22%', '0%'], transition: { duration: 0.24, ease: 'easeInOut' as const } }

interface Props {
  member: Member
  /** How many notes stand below it. */
  marks: number
  /** Hops its whole turn whenever this grows. */
  cue: number
  /** Hops once whenever this grows: its instrument was hit. */
  hits?: number
  lit?: number
  /** Its notes are about to be the answer. */
  filling?: number
  label: string
  onTouch: () => void
  /** Light at its feet: the child plays for this one. */
  light?: 'turn'
  /** Has nothing to play yet when it is touched. */
  quiet?: boolean
  /** Which repeat it belongs to, once that is to be seen. */
  unit?: number
}

/** One of the row. */
export function Performer({ member, marks, cue, hits = 0, lit, filling, label, onTouch, light, quiet, unit }: Props) {
  const { friend, instrument, count } = member
  const controls = useAnimationControls()
  const [touches, setTouches] = useState(0)
  // The cue falls back to zero when the turn is over, which is nothing to hop for.
  const [seen, setSeen] = useState({ cue, hits, touches, byHit: false })
  if (cue > seen.cue || touches > seen.touches) setSeen({ cue: Math.max(cue, seen.cue), hits, touches, byHit: false })
  else if (hits > seen.hits) setSeen({ ...seen, hits, byHit: true })
  const turns = seen.cue + touches * 100000
  useEffect(() => {
    if (turns > 0) void controls.start(hopping(count))
    // Only a new turn counts: a changed number of notes is told by `hits`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turns, controls])
  useEffect(() => {
    if (hits > 0) void controls.start(HOP)
  }, [hits, controls])
  const touch = useTouch(() => {
    if (!quiet) setTouches((n) => n + 1)
    onTouch()
  })
  const ground = unit === undefined ? (light ?? '') : `unit unit-${unit % 2}`
  return (
    <button type="button" className={`plain-button performer ${SIZES[friend]} ${ground}`} aria-label={label} {...touch}>
      <motion.span className="performer-body" animate={controls}>
        <FriendArt friend={friend} />
        <span className={`held ${instrument}`}>
          <InstrumentArt instrument={instrument} />
        </span>
      </motion.span>
      <Marks count={marks} cue={turns} atOnce={seen.byHit} lit={lit} filling={filling} />
    </button>
  )
}
