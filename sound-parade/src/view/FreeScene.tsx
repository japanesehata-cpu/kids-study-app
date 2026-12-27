import { useState } from 'react'
import { placeOf, rowSizeOf, type Newcomer } from '../rules/company'
import { INSTRUMENTS, MANNERS, type Friend, type Instrument, type Member } from '../rules/members'
import { chordAt, turnOf } from '../rules/score'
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

interface Props {
  save: Save
  onEnter: (friend: Friend, chosen: number) => { row: Member[]; place: number }
  onTake: (instrument: Instrument, chosen: number) => Member[]
  /** Returns who joins with this march. */
  onMarch: () => Newcomer | null
  onNext: () => void
}

/** One's own parade: there is nothing to get right here. */
export function FreeScene({ save, onEnter, onTake, onMarch, onNext }: Props) {
  const { row } = save
  const { moment, playing, play } = usePerformance()
  const [chosen, setChosen] = useState(Math.max(0, row.length - 1))
  /** Hops at once when put in or changed. */
  const [entered, setEntered] = useState({ place: -1, serial: 0 })
  /** Stays away until the march is over. */
  const [newcomer, setNewcomer] = useState<{ who: Newcomer; here: boolean } | null>(null)
  const company = companyOf(save)
  const isHere = (who: Newcomer) => newcomer?.who !== who || newcomer.here
  const idle = useIdleHint(`${row.length}-${playing}`, 7000, 7000)
  // Places keep their width from the start, so that nobody shrinks when another one comes.
  const size = Math.max(4, playing ? row.length : Math.min(rowSizeOf(save.parades), row.length + 1))

  const sound = (members: Member[], place: number) => {
    playNotes(turnOf(members[place], chordAt(place, members.length)))
    setEntered((e) => ({ place, serial: e.serial + 1 }))
  }
  const march = () => {
    if (playing || row.length === 0) return
    const who = onMarch()
    if (who) setNewcomer({ who, here: false })
    play(row, { laps: 2, bandFrom: 1, ending: true }, () => {
      if (!who) return
      setNewcomer({ who, here: true })
      const member = INSTRUMENTS.includes(who as Instrument) ? { friend: 'unicorn' as const, instrument: who as Instrument } : { friend: who as Friend, instrument: 'bell' as const }
      playNotes(turnOf(member, 'C'), 0.35)
    })
  }
  /** During the march, everything fits the chord of the moment. */
  const touchMember = (place: number) => {
    if (playing) {
      playNotes(turnOf(row[place], chordAt(typeof moment.place === 'number' ? moment.place : 0, row.length)))
      return
    }
    setChosen(place)
    playNotes(turnOf(row[place], chordAt(place, row.length)))
  }
  const cueOf = (i: number) => (moment.place === i || moment.place === 'all' ? moment.serial : 0)
  const entryOf = (i: number) => (entered.place === i ? entered.serial : 0)
  const cheer = playing ? moment.serial : 0
  const canGoOn = save.marched && !playing

  return (
    <>
      <Stage
        place={placeOf(save.parades)} size={size} rolling={playing}
        pose={moment.place === 'all' ? 'joy' : playing && moment.serial % 2 === 1 ? 'down' : 'up'}
        cocoLabel={S.march} onCoco={march} inviting={!playing && row.length > 0}
        petals={moment.place === 'all' || (canGoOn && newcomer?.here === true)} onNext={canGoOn ? onNext : undefined}
      >
        {row.map((member, i) => (
          <span key={i} className="slot">
            <Performer
              friend={member.friend} instrument={member.instrument} cue={cueOf(i)} entry={entryOf(i)} label={S.inRow(member)}
              chosen={!playing && i === chosen} onTouch={() => touchMember(i)}
            />
          </span>
        ))}
      </Stage>
      <div className={`tray company${playing ? ' watching' : ''}`}>
        <div className="instruments">
          {company.instruments.filter(isHere).map((instrument) => (
            <Choice
              key={instrument} label={INSTRUMENT_NAMES[instrument]} cheer={cheer} className={newcomer?.who === instrument ? 'new' : ''}
              onTouch={() => {
                if (playing) return
                if (row[chosen]) sound(onTake(instrument, chosen), chosen)
                else playNotes(turnOf({ friend: 'rabbit', instrument }, 'C'))
              }}
            >
              <InstrumentArt instrument={instrument} />
            </Choice>
          ))}
        </div>
        <div className="friends">
          {company.friends.filter(isHere).map((friend) => (
            <Choice
              key={friend} label={FRIEND_NAMES[friend]} cheer={cheer} className={`${MANNERS[friend].size}${newcomer?.who === friend ? ' new' : ''}`}
              onTouch={() => {
                if (playing) return
                const next = onEnter(friend, chosen)
                setChosen(next.place)
                sound(next.row, next.place)
              }}
            >
              <FriendArt friend={friend} />
            </Choice>
          ))}
        </div>
      </div>
      {idle && !playing && <GuideHand key={row.length} at={canGoOn ? '.next' : row.length < 2 ? '.friends .choice' : '.coco'} />}
    </>
  )
}
