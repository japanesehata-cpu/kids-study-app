import { useEffect, useRef, useState } from 'react'
import { random } from '../lib/random'
import { useTouch } from '../lib/useTouch'
import { companyAfter, newcomerAfter, placeOf, type Newcomer } from '../rules/company'
import { COUNT_MAX, INSTRUMENTS, type Friend, type Instrument, type Member } from '../rules/members'
import { castFor } from '../rules/rounds'
import { MADE, ROW_MAX, chordAt, marchOf, noteOf, turnOf } from '../rules/score'
import { InstrumentArt } from './art'
import { BigInstrument } from './BigInstrument'
import { FriendArt } from './FriendArt'
import { GuideHand } from './GuideHand'
import { IconArt } from './IconArt'
import { playNotes } from './instruments'
import { Performer } from './Performer'
import { Stage } from './Stage'
import { FRIEND_NAMES, INSTRUMENT_NAMES, S } from './strings'
import { useIdleHint } from './useIdleHint'
import { usePerformance } from './usePerformance'
import { useSettled } from './useSettled'

const IDLE_MS = 7000
/** To meet the newcomer, or to begin once more. */
const GO_ON_MS = 5000
const NEVER_MS = 1e9

interface Props {
  parades: number
  /** This parade has marched before, so that nobody joins again. */
  marched: boolean
  onMarch: (unit: Member[]) => void
  onNext: () => void
}

/** The child's own rule, made just as a round is answered: hit the instrument, rest the hand.
 * That for the first two; the others repeat them, and off they march. */
export function MakeScene({ parades, marched, onMarch, onNext }: Props) {
  const [{ friends, instrument }] = useState(() => castFor(companyAfter(parades), newcomerAfter(parades - 1), random))
  const { moment, play } = usePerformance()
  const [phase, setPhase] = useState<'make' | 'march' | 'done'>('make')
  /** How often each of the first two sounds, as far as that is decided. */
  const [counts, setCounts] = useState<number[]>([])
  const [hits, setHits] = useState(0)
  /** For the hops: goes on where `hits` stops. */
  const [touches, setTouches] = useState(0)
  /** So many places have been heard since the march began. */
  const [heard, setHeard] = useState(0)
  /** Who has joined with this march, once it is over. */
  const [guest, setGuest] = useState<Newcomer | null>(null)
  /** Counts whoever was made to sound, for the waiting after the march. */
  const [sounded, setSounded] = useState(0)
  // Fast fingers can touch again before React has drawn the last one.
  const latest = useRef({ phase: 'make', counts: [] as number[], hits: 0 })

  if (phase === 'march' && typeof moment.place === 'number' && moment.turn >= heard && heard < ROW_MAX) setHeard(Math.min(ROW_MAX, moment.turn + 1))

  const memberAt = (i: number, count: number): Member => ({ friend: friends[i % MADE], instrument, count })
  const open = phase === 'make' ? counts.length : -1
  const rolling = phase === 'march' && (moment.turn >= ROW_MAX || moment.place === 'all')

  const hit = () => {
    const now = latest.current
    if (now.phase === 'march') return
    if (now.phase === 'done') {
      // Once more, from the first.
      Object.assign(now, { phase: 'make', counts: [], hits: 0 })
      setPhase('make')
      setCounts([])
      setHeard(0)
      setGuest(null)
    }
    const place = now.counts.length
    playNotes([noteOf(memberAt(place, 1), chordAt(place, ROW_MAX), now.hits)])
    now.hits = Math.min(COUNT_MAX, now.hits + 1)
    setHits(now.hits)
    setTouches((n) => n + 1)
  }

  /** The hand rests, or ココ was touched. */
  const settle = () => {
    const now = latest.current
    if (now.phase !== 'make' || now.hits === 0) return
    now.counts = [...now.counts, now.hits]
    now.hits = 0
    setCounts(now.counts)
    setHits(0)
    if (now.counts.length === MADE) march(now.counts)
  }

  const march = (made: number[]) => {
    const unit = made.map((count, i) => memberAt(i, count))
    const joining = marched ? null : newcomerAfter(parades)
    latest.current.phase = 'march'
    setPhase('march')
    onMarch(unit)
    play(marchOf(unit), { laps: 2, bandFrom: 1, ending: true }, () => {
      latest.current.phase = 'done'
      setHeard(ROW_MAX)
      setPhase('done')
      setGuest(joining)
    })
  }

  const filling = useSettled(phase === 'make' && hits > 0 ? touches : null, settle)
  const teaching = parades === 0 && !marched
  // Only what sounds holds it back: a finger on the sky may be asking for the next one.
  useSettled(phase === 'done' ? sounded : null, onNext, { ms: GO_ON_MS, anyTouch: false })
  const firstWait = phase !== 'make' ? NEVER_MS : teaching ? 700 : IDLE_MS
  const idle = useIdleHint(`${phase}-${counts.length}-${hits}`, firstWait, IDLE_MS)

  return (
    <>
      <Stage
        place={placeOf(parades)} size={ROW_MAX} rolling={rolling}
        pose={phase === 'done' || moment.place === 'all' ? 'joy' : phase === 'march' && moment.serial % 2 === 1 ? 'down' : 'up'}
        cocoLabel={S.answer} onCoco={settle}
        petals={phase === 'done' || moment.place === 'all'}
        guest={guest && <Guest who={guest} onSound={() => setSounded((n) => n + 1)} />}
      >
        {Array.from({ length: ROW_MAX }, (_, i) => {
          const turn = i === open
          const count = turn ? hits : (counts[i] ?? (i < heard ? counts[i % MADE] : 0))
          const friend = friends[i % MADE]
          return (
            <span key={i} className={`slot${turn || count > 0 ? '' : ' later'}`}>
              <Performer
                member={memberAt(i, Math.max(1, count))} marks={count} cue={moment.place === i || moment.place === 'all' ? moment.serial : 0} hits={turn ? touches : 0}
                label={turn ? S.yourTurn(friend) : count > 0 ? S.inRow(memberAt(i, count)) : S.later(friend)}
                light={turn ? 'turn' : undefined} quiet={turn || count === 0} filling={turn ? filling : undefined} unit={phase !== 'make' && count > 0 ? Math.floor(i / MADE) : undefined}
                onTouch={() => {
                  if (turn || count === 0) return
                  setSounded((n) => n + 1)
                  // During the march, everything fits the chord of the moment.
                  playNotes(turnOf(memberAt(i, count), chordAt(typeof moment.place === 'number' ? moment.place : i, ROW_MAX)))
                }}
              />
            </span>
          )
        })}
      </Stage>
      <BigInstrument instrument={instrument} away={phase === 'march'} touches={touches} onHit={hit} />
      {idle && phase === 'make' && hits === 0 && <GuideHand at=".big-instrument" />}
    </>
  )
}

const isInstrument = (who: Newcomer): who is Instrument => INSTRUMENTS.includes(who as Instrument)

/** As long as `walk-up` in sound-parade.css. */
const ARRIVED_S = 1.1

/** Somebody new, who comes hopping down the street to ココ and sounds. */
function Guest({ who, onSound }: { who: Newcomer; onSound: () => void }) {
  const sound = (delay: number) => {
    const member: Pick<Member, 'friend' | 'instrument'> = isInstrument(who) ? { friend: 'unicorn', instrument: who } : { friend: who as Friend, instrument: 'bell' }
    return playNotes(turnOf({ ...member, count: 3 }, 'C'), delay)
  }
  useEffect(() => {
    sound(ARRIVED_S)
    // Once, when it comes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const touch = useTouch(() => {
    sound(0)
    onSound()
  })
  return (
    <button type="button" className={`plain-button guest${isInstrument(who) ? ' thing' : ''}`} aria-label={isInstrument(who) ? INSTRUMENT_NAMES[who] : FRIEND_NAMES[who]} {...touch}>
      <span className="guest-body">{isInstrument(who) ? <InstrumentArt instrument={who} /> : <FriendArt friend={who} />}</span>
      {(['sparkle', 'heart', 'sparkle'] as const).map((icon, i) => <span key={i} className="guest-cheer"><IconArt icon={icon} /></span>)}
    </button>
  )
}
