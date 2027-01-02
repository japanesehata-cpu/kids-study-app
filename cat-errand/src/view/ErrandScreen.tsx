import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { BigButton } from '../lib/BigButton'
import { friendAfter, giftsFor } from '../rules/town'
import { hintOf, type Round, type Run } from '../rules/round'
import { FieldArt } from './FieldArt'
import { GiftArt } from './GiftArt'
import { GuideHand, Hand } from './Hand'
import { PictureArt } from './PictureArt'
import { PlayHeader } from './PlayHeader'
import { SpellRow } from './SpellRow'
import { Wish } from './Wish'
import { placeStyle } from './pictures'
import { playFidget, playLay, playNoRoom, playTakeBack } from './sounds'
import { S } from './strings'
import { useHint } from './useHint'
import { useWalk } from './useWalk'

interface Props {
  round: Round
  /** Finished before this one. */
  rounds: number
  /** So many in a row were settled by the first walk. */
  row: number
  onLay: (card: number) => void
  onTake: (place: number) => void
  /** Settles, and tells, what will come of it. */
  onLaunch: () => Run | null
  onArrive: () => void
  onHome: () => void
}

/** One round. Give it a new key for the next. */
export function ErrandScreen({ round, rounds, row, onLay, onTake, onLaunch, onArrive, onHome }: Props) {
  const [trail, setTrail] = useState<number[]>([])
  const [mark, setMark] = useState<{ place: number; lap: number } | null>(null)
  const [full, setFull] = useState(0)
  const { walking, start, stop } = useWalk({
    onArrive,
    onReturn: (run) => {
      setTrail(run.steps.filter((step) => step.fate === 'on').map((step) => step.to!))
      const { slot, lap } = run.steps[run.steps.length - 1]
      setMark({ place: slot, lap })
    },
  })
  const wanted = useHint(walking === null, round.tries)
  const friend = friendAfter(rounds)
  const gifts = useMemo(() => giftsFor(friend, round.items.length), [friend, round.items.length])

  // A round of practice shows how it is done.
  const shows = round.practice === true && !walking
  const helps = !walking && (wanted || shows)
  const next = useMemo(() => (helps ? hintOf(round) : null), [helps, round])
  const hint = shows ? null : next
  // What is wrong in a row that was given is seen best by trying it.
  const triesFirst = round.given !== null && !mark && round.slots.every((card, i) => card === round.given![i])
  const guide = shows && !triesFirst ? next : null
  useEffect(() => {
    if (hint) playFidget()
  }, [hint])

  const arriving = walking?.run.arrived === true
  const change = (act: () => void) => {
    // It has as good as arrived: nothing can be changed any more.
    if (arriving) return
    if (walking) stop()
    act()
  }
  const lay = (card: number) =>
    change(() => {
      if (!round.slots.includes(null)) {
        setFull((n) => n + 1)
        return playNoRoom()
      }
      setMark(null)
      playLay(round.slots.filter((i) => i !== null).length)
      onLay(card)
    })
  const take = (place: number) =>
    change(() => {
      setMark(null)
      playTakeBack()
      onTake(place)
    })
  const go = () => {
    if (walking) return
    const run = onLaunch()
    if (!run) return
    setTrail([])
    setMark(null)
    start(run)
  }

  const step = walking && (walking.phase === 'walk' || walking.phase === 'stop') ? walking.run.steps[walking.at] : null
  const taken = walking?.taken ?? []
  const ready = round.slots.some((i) => i !== null)
  return (
    <div className="screen errand" data-kind={round.kind}>
      <span className="place" style={placeStyle('meadow')} aria-hidden="true" />
      <PlayHeader onHome={onHome}>
        <Wish friend={friend} gifts={gifts} got={round.items.map((cell) => taken.includes(cell))} asking={walking?.phase === 'stop' && walking.run.end === 'missing'} />
      </PlayHeader>
      <div className="field-place">
        <FieldArt field={round} friend={friend} gifts={gifts} walking={walking} trail={trail} />
      </div>
      <div className="desk" style={{ '--slots': round.slots.length, '--in-line': round.hand.length > 5 ? 3 : round.hand.length } as CSSProperties}>
        <SpellRow round={round} active={step?.slot ?? null} lap={step?.lap ?? 0} mark={mark} hint={hint && 'slot' in hint ? hint.slot : null} guide={guide && 'slot' in guide ? guide.slot : null} full={full} onTake={take}>
          <BigButton className={`go${ready && !walking ? '' : ' off'}`} onClick={go}>
            {S.go}
            {row > 0 && <span className="go-row" role="img" aria-label={S.inARow(row)}><i><GiftArt gift="star" /></i>{row}</span>}
            <span className="go-star"><PictureArt name="wand" emoji="🪄" /></span>
            {shows && guide === null && <GuideHand />}
          </BigButton>
        </SpellRow>
        <Hand round={round} hint={hint && 'card' in hint ? hint.card : null} guide={guide && 'card' in guide ? guide.card : null} onLay={lay} />
      </div>
    </div>
  )
}
