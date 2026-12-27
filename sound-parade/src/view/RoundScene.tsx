import { motion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { useTouch } from '../lib/useTouch'
import type { Place } from '../rules/company'
import { COUNT_MAX, type Instrument, type Member } from '../rules/members'
import { answerOf, modelOf, type Round } from '../rules/rounds'
import { chordAt, noteOf, turnOf } from '../rules/score'
import { InstrumentArt } from './art'
import { GuideHand } from './GuideHand'
import { playNotes } from './instruments'
import { Performer } from './Performer'
import { Stage } from './Stage'
import { INSTRUMENT_NAMES, S } from './strings'
import { useIdleHint } from './useIdleHint'
import { usePerformance } from './usePerformance'

const BEFORE_FIRST_MS = 700
const IDLE_MS = 7000
const NEVER_MS = 1e9

interface Props {
  round: Round
  place: Place
  /** The very first round, where the hand shows how to answer. */
  teaching: boolean
  /** Whether it was right. */
  onAnswer: (count: number) => boolean
  onNext: () => void
}

/** Listen, find out how often the last one has to sound, hit it as often, and tell ココ. */
export function RoundScene({ round, place, teaching, onAnswer, onNext }: Props) {
  const { members, open, unit } = round
  const size = members.length
  const model = modelOf(round)
  const { moment, playing, play } = usePerformance()
  /** `listen`: they play, the child listens. */
  const [phase, setPhase] = useState<'listen' | 'hit' | 'compare' | 'finale' | 'done'>('listen')
  /** So many places have been heard since the listening began. */
  const [heard, setHeard] = useState(0)
  const [hits, setHits] = useState(0)
  /** For the hops: goes on where `hits` stops. */
  const [touches, setTouches] = useState(0)
  // Fast fingers can hit again before React has drawn the last one.
  const count = useRef(0)

  if (phase === 'listen' && typeof moment.place === 'number' && moment.place >= heard) setHeard(moment.place + 1)
  // The model shows once more how it goes, and what was hit is wiped away.
  const showing = phase === 'compare' && moment.place === model && moment.turn > 0
  if (showing && hits > 0) setHits(0)

  const listen = () => {
    setPhase('listen')
    setHeard(0)
    play(members.map((m, i) => (i === open ? null : m)), {}, () => {
      setHeard(size)
      setPhase('hit')
    })
  }
  useEffect(() => {
    const first = setTimeout(listen, BEFORE_FIRST_MS)
    return () => clearTimeout(first)
    // Once, when the round begins.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const hit = () => {
    if (phase !== 'hit') return
    playNotes([noteOf(members[open], chordAt(open, size), count.current)])
    count.current = Math.min(COUNT_MAX, count.current + 1)
    setHits(count.current)
    setTouches((n) => n + 1)
  }

  const askCoco = () => {
    if (phase !== 'hit') return
    const tried = count.current
    if (tried === 0) {
      listen()
      return
    }
    count.current = 0
    if (onAnswer(tried)) {
      setPhase('finale')
      play(members, { bandFrom: 0, ending: true }, () => setPhase('done'))
      return
    }
    setPhase('compare')
    const between = Array.from({ length: unit + 1 }, (_, i) => model + i)
    play(members.map((m, i): Member => (i === open ? { ...m, count: tried } : m)), { places: [...between, model] }, () => {
      setHits(0)
      setPhase('hit')
    })
  }

  const over = phase === 'finale' || phase === 'done'
  // Never while they play. In the first round almost at once, but the instrument has to be up.
  const firstWait = phase !== 'hit' && phase !== 'done' ? NEVER_MS : !teaching || phase === 'done' ? IDLE_MS : hits > 0 ? 2000 : 600
  const idle = useIdleHint(`${phase}-${hits}`, firstWait, teaching && hits > 0 ? 2000 : IDLE_MS)
  const cueOf = (i: number) => (moment.place === i || moment.place === 'all' ? moment.serial : 0)
  const litOf = (i: number) => {
    if (i !== model) return 0
    if (showing) return COUNT_MAX
    return phase === 'hit' && round.misses >= 2 ? hits : 0
  }

  return (
    <>
      <Stage
        place={place} size={size} pose={phase === 'done' || moment.place === 'all' ? 'joy' : playing && moment.serial % 2 === 1 ? 'down' : 'up'}
        cocoLabel={hits > 0 ? S.answer : S.listen} onCoco={askCoco} offer={phase !== 'hit' ? undefined : hits > 0 ? 'arrow' : 'note'}
        petals={phase === 'done' || moment.place === 'all'} onNext={phase === 'done' ? onNext : undefined}
      >
        {members.map((member, i) => {
          const waiting = i === open && !over
          return (
            <span key={i} className="slot">
              <Performer
                member={waiting ? { ...member, count: Math.max(1, hits) } : member} cue={waiting && phase !== 'compare' ? 0 : cueOf(i)} hits={waiting ? touches : 0}
                marks={waiting ? hits : i < heard ? member.count : 0} lit={litOf(i)}
                label={waiting ? S.yourTurn(member.friend) : S.inRow(member)} light={waiting ? 'turn' : undefined} unit={over ? Math.floor(i / unit) : undefined}
                onTouch={() => {
                  if (!waiting && phase === 'hit') playNotes(turnOf(member, chordAt(i, size)))
                }}
              />
            </span>
          )
        })}
      </Stage>
      <div className="tray one">
        <BigInstrument instrument={answerOf(round).instrument} away={phase !== 'hit'} touches={touches} onHit={hit} />
      </div>
      {idle && phase === 'hit' && <GuideHand key={hits > 0 ? 'coco' : 'hit'} at={hits > 0 ? '.coco' : '.big-instrument'} />}
      {idle && phase === 'done' && <GuideHand key="next" at=".next" />}
    </>
  )
}

/** The child's own: comes up when it is the child's turn. */
function BigInstrument({ instrument, away, touches, onHit }: { instrument: Instrument; away: boolean; touches: number; onHit: () => void }) {
  const touch = useTouch(onHit)
  return (
    <button type="button" className={`plain-button big-instrument${away ? ' away' : ''}`} aria-label={INSTRUMENT_NAMES[instrument]} disabled={away} {...touch}>
      <motion.span key={touches} className="choice-body" initial={false} animate={touches > 0 ? { scale: [0.88, 1.06, 1] } : {}} transition={{ duration: 0.2 }}>
        <InstrumentArt instrument={instrument} />
      </motion.span>
    </button>
  )
}
