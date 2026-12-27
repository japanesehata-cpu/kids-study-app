import { motion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { placeOf, type Newcomer } from '../rules/company'
import { INSTRUMENTS, SIZES, type Friend, type Instrument, type Member } from '../rules/members'
import { UNIT_MAX, chordAt, marchOf, noteOf, turnOf } from '../rules/score'
import type { Save } from '../state/save'
import { companyOf } from '../state/session'
import { InstrumentArt } from './art'
import { Choice } from './Choice'
import { FriendArt } from './FriendArt'
import { GuideHand } from './GuideHand'
import { playNotes } from './instruments'
import { Performer } from './Performer'
import { Stage } from './Stage'
import { FRIEND_NAMES, INSTRUMENT_NAMES, S } from './strings'
import { useIdleHint } from './useIdleHint'
import { usePerformance } from './usePerformance'

/** Time for the repeats to run in behind the first ones. */
const RUN_IN_MS = 900

interface Props {
  save: Save
  onEnter: (friend: Friend, chosen: number) => { row: Member[]; place: number }
  onHit: (instrument: Instrument, chosen: number, anew: boolean) => Member[]
  /** Returns who joins with this march. */
  onMarch: () => Newcomer | null
  onNext: () => void
}

/** The child's own rule: up to three friends, each as often as one likes. The march repeats it. */
export function FreeScene({ save, onEnter, onHit, onMarch, onNext }: Props) {
  const { row } = save
  const { moment, play } = usePerformance()
  const [marching, setMarching] = useState(false)
  const [chosen, setChosen] = useState(Math.max(0, row.length - 1))
  /** The next hit is the first of a new count. */
  const anew = useRef(true)
  const [entered, setEntered] = useState({ place: -1, serial: 0 })
  const [struck, setStruck] = useState({ place: -1, serial: 0 })
  /** Stays away until the march is over. */
  const [newcomer, setNewcomer] = useState<{ who: Newcomer; here: boolean } | null>(null)
  const soon = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(soon.current), [])

  const company = companyOf(save)
  const isHere = (who: Newcomer) => newcomer?.who !== who || newcomer.here
  const idle = useIdleHint(`${row.length}-${marching}`, 7000, 7000)
  const shown = marching ? marchOf(row) : row
  // Already with the chords of the march to come.
  const chordOf = (place: number, unit: Member[]) => chordAt(place, marchOf(unit).length)

  const choose = (place: number) => {
    setChosen(place)
    anew.current = true
  }
  const hit = (instrument: Instrument) => {
    if (marching) return
    if (!row[chosen]) {
      playNotes([noteOf({ friend: 'rabbit', instrument }, 'C', 0)])
      return
    }
    const next = onHit(instrument, chosen, anew.current)
    anew.current = false
    playNotes([noteOf(next[chosen], chordOf(chosen, next), next[chosen].count - 1)])
    setStruck((s) => ({ place: chosen, serial: s.serial + 1 }))
  }
  const march = () => {
    if (marching || row.length === 0) return
    const who = onMarch()
    if (who) setNewcomer({ who, here: false })
    setMarching(true)
    soon.current = setTimeout(() => {
      play(marchOf(row), { laps: 2, bandFrom: 1, ending: true }, () => {
        setMarching(false)
        anew.current = true
        if (!who) return
        setNewcomer({ who, here: true })
        const member = INSTRUMENTS.includes(who as Instrument) ? { friend: 'unicorn' as const, instrument: who as Instrument } : { friend: who as Friend, instrument: 'bell' as const }
        playNotes(turnOf({ ...member, count: 3 }, 'C'), 0.35)
      })
    }, RUN_IN_MS)
  }
  /** During the march, everything fits the chord of the moment. */
  const touchMember = (place: number) => {
    if (marching) {
      playNotes(turnOf(shown[place], chordAt(typeof moment.place === 'number' ? moment.place : 0, shown.length)))
      return
    }
    choose(place)
    playNotes(turnOf(row[place], chordOf(place, row)))
  }
  const cueOf = (i: number) => (moment.place === i || moment.place === 'all' ? moment.serial : 0) + (entered.place === i ? entered.serial * 1000 : 0)
  const cheer = marching ? moment.serial : 0
  const canGoOn = save.marched && !marching

  return (
    <>
      <Stage
        place={placeOf(save.parades)} size={marching ? shown.length : UNIT_MAX} rolling={marching}
        pose={moment.place === 'all' ? 'joy' : marching && moment.serial % 2 === 1 ? 'down' : 'up'}
        cocoLabel={S.march} onCoco={march} offer={!marching && row.length > 0 ? 'arrow' : undefined}
        petals={moment.place === 'all' || (canGoOn && newcomer?.here === true)} onNext={canGoOn ? onNext : undefined}
      >
        {shown.map((member, i) => (
          <motion.span key={i} className="slot" initial={i < row.length ? false : { x: '60vw' }} animate={{ x: 0 }} transition={{ duration: 0.7, ease: 'easeOut' }}>
            <Performer
              member={member} marks={member.count} cue={cueOf(i)} hits={struck.place === i ? struck.serial : 0} label={S.inRow(member)}
              light={!marching && i === chosen ? 'chosen' : undefined} unit={marching ? Math.floor(i / row.length) : undefined} onTouch={() => touchMember(i)}
            />
          </motion.span>
        ))}
      </Stage>
      <div className={`tray company${marching ? ' watching' : ''}`}>
        <div className="instruments">
          {company.instruments.filter(isHere).map((instrument) => (
            <Choice key={instrument} label={INSTRUMENT_NAMES[instrument]} cheer={cheer} className={newcomer?.who === instrument ? 'new' : ''} onTouch={() => hit(instrument)}>
              <InstrumentArt instrument={instrument} />
            </Choice>
          ))}
        </div>
        <div className="friends">
          {company.friends.filter(isHere).map((friend) => (
            <Choice
              key={friend} label={FRIEND_NAMES[friend]} cheer={cheer} className={`${SIZES[friend]}${newcomer?.who === friend ? ' new' : ''}`}
              onTouch={() => {
                if (marching) return
                const next = onEnter(friend, chosen)
                choose(next.place)
                playNotes(turnOf(next.row[next.place], chordOf(next.place, next.row)))
                setEntered((e) => ({ place: next.place, serial: e.serial + 1 }))
              }}
            >
              <FriendArt friend={friend} />
            </Choice>
          ))}
        </div>
      </div>
      {idle && !marching && (canGoOn ? <GuideHand key="next" at=".next" /> : row.length === 0 ? <GuideHand key="friend" at=".friends .choice" /> : <HitOrMarch />)}
    </>
  )
}

/** Points at the instruments and at ココ in turn: both are good ideas. */
function HitOrMarch() {
  const [march, setMarch] = useState(false)
  useEffect(() => {
    const turn = setInterval(() => setMarch((m) => !m), 2500)
    return () => clearInterval(turn)
  }, [])
  return march ? <GuideHand key="coco" at=".coco" /> : <GuideHand key="hit" at=".instruments .choice" />
}
