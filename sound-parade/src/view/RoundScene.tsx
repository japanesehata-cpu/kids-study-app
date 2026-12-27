import { useEffect, useRef, useState } from 'react'
import type { Place } from '../rules/company'
import { MANNERS, type Member } from '../rules/members'
import { answerOf, clueOf, isFull, nextPlace, type Round } from '../rules/rounds'
import { chordAt, turnOf } from '../rules/score'
import { InstrumentArt } from './art'
import { Choice } from './Choice'
import { FriendArt } from './FriendArt'
import { GuideHand } from './GuideHand'
import { IconArt } from './IconArt'
import { playNotes } from './instruments'
import { Performer } from './Performer'
import { Stage } from './Stage'
import { FRIEND_NAMES, INSTRUMENT_NAMES, S } from './strings'
import { useIdleHint } from './useIdleHint'
import { usePerformance } from './usePerformance'

const BEFORE_FIRST_MS = 700
/** The friend's own sound comes first, then everybody's. */
const AFTER_CHOICE_MS = 1150

interface Props {
  round: Round
  place: Place
  /** The very first round, where the hand shows how to choose. */
  teaching: boolean
  onChoose: (option: Member) => { right: boolean; round: Round | null }
  onNext: () => void
}

export function RoundScene({ round, place, teaching, onChoose, onNext }: Props) {
  const { kind, members, open, options } = round
  const { moment, playing, play, stop } = usePerformance()
  const [listened, setListened] = useState(false)
  const [done, setDone] = useState(false)
  /** The last wrong ones, to shake their heads. */
  const [noes, setNoes] = useState<Record<number, number>>({})
  /** The one that has just come in hops at once. */
  const [entered, setEntered] = useState({ place: -1, serial: 0 })
  const wait = useRef<ReturnType<typeof setTimeout>>(undefined)
  const full = isFull(round)
  const demonstrating = kind === 'copy' && playing && !full
  const idle = useIdleHint(`${listened}-${round.filled}-${round.misses}`, 7000, 7000)

  const listen = (now: Round) => {
    if (now.kind === 'copy') {
      // After two wrong tries only as far as the friend looked for.
      play(now.members, { until: now.misses >= 2 ? nextPlace(now) + 1 : undefined }, () => setListened(true))
    } else {
      play(now.members.map((m, i) => (i === nextPlace(now) ? null : m)), {}, () => setListened(true))
    }
  }

  useEffect(() => {
    const first = setTimeout(() => listen(round), BEFORE_FIRST_MS)
    return () => {
      clearTimeout(first)
      clearTimeout(wait.current)
    }
    // Once, when the round begins.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const choose = (option: Member, index: number) => {
    if (full || (kind === 'copy' && (demonstrating || !listened))) return
    clearTimeout(wait.current)
    stop()
    const at = nextPlace(round)
    playNotes(turnOf(option, chordAt(at, members.length)))
    const { right, round: next } = onChoose(option)
    if (!next) return
    if (!right) {
      setNoes((n) => ({ ...n, [index]: (n[index] ?? 0) + 1 }))
      wait.current = setTimeout(() => listen(next), AFTER_CHOICE_MS)
      return
    }
    setEntered((e) => ({ place: at, serial: e.serial + 1 }))
    if (isFull(next)) wait.current = setTimeout(() => play(next.members, { bandFrom: 0, ending: true }, () => setDone(true)), AFTER_CHOICE_MS)
  }

  const isOpen = (i: number) => open.indexOf(i) >= round.filled
  const shown = (i: number) => !isOpen(i) || (demonstrating && typeof moment.place === 'number' && i <= moment.place)
  const cueOf = (i: number) => (moment.place === i || moment.place === 'all' ? moment.serial : 0)
  const entryOf = (i: number) => (entered.place === i ? entered.serial : 0)
  const clues = clueOf(round)
  const finale = done || (full && moment.place === 'all')

  return (
    <>
      <Stage
        place={place} size={members.length} pose={finale ? 'joy' : playing && moment.serial % 2 === 1 ? 'down' : 'up'}
        cocoLabel={S.listen} petals={finale} onNext={done ? onNext : undefined}
        inviting={listened && !playing && !full}
        onCoco={() => {
          if (full) return
          clearTimeout(wait.current)
          listen(round)
        }}
      >
        {members.map((member, i) => (
          <span key={i} className="slot">
            {shown(i) ? (
              <Performer
                friend={member.friend} instrument={member.instrument} cue={cueOf(i)} entry={entryOf(i)} label={S.inRow(member)} waving={clues.includes(i) && !playing}
                onTouch={() => playNotes(turnOf(member, chordAt(i, members.length)))}
              />
            ) : (
              <span className={`spot${moment.place === i || (listened && !playing && i === nextPlace(round)) ? ' lit' : ''}`}>
                {kind === 'hold' ? (
                  <Performer friend={member.friend} instrument={null} cue={cueOf(i)} label={S.waiting(member.friend)} onTouch={() => {}} />
                ) : (
                  <IconArt icon="sparkle" />
                )}
              </span>
            )}
          </span>
        ))}
      </Stage>
      <div className={`tray options${kind === 'hold' ? ' things' : ''}`} data-count={options.length}>
        {options.map((option, i) => (
          <Choice
            key={i} label={kind === 'hold' ? INSTRUMENT_NAMES[option.instrument] : FRIEND_NAMES[option.friend]} onTouch={() => choose(option, i)}
            noes={noes[i]} cheer={full && moment.place !== null ? moment.serial : 0} pointed={!full && option === options.find((o) => same(o, answerOf(round)))}
            gone={isPlaced(round, option)} className={kind === 'hold' ? '' : MANNERS[option.friend].size}
          >
            {kind === 'hold' ? (
              <InstrumentArt instrument={option.instrument} />
            ) : (
              <>
                <FriendArt friend={option.friend} />
                <span className={`held ${option.instrument}`}>
                  <InstrumentArt instrument={option.instrument} />
                </span>
              </>
            )}
          </Choice>
        ))}
      </div>
      {listened && !playing && !full && (teaching ? <GuideHand key="answer" at="[data-pointed]" /> : idle && <GuideHand key="coco" at=".coco" />)}
      {done && idle && <GuideHand key="next" at=".next" />}
    </>
  )
}

const same = (a: Member, b: Member) => a.friend === b.friend && a.instrument === b.instrument

/** Copied friends walk from below into the row; the others may be needed again. */
function isPlaced({ kind, members, open, filled }: Round, option: Member): boolean {
  if (kind === 'copy') return open.slice(0, filled).some((i) => same(members[i], option))
  return false
}
