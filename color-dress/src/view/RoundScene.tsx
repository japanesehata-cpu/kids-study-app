import { motion, useIsPresent, useReducedMotion } from 'framer-motion'
import { useRef, useState, type CSSProperties } from 'react'
import { usePress } from '../lib/usePress'
import { colorOf, mixOf, type Color, type Drop } from '../rules/colors'
import { nextTouch } from '../rules/hint'
import type { Score } from '../rules/score'
import { partsOf, wrongParts, type Part } from '../rules/orders'
import type { DressColors, Round, Save } from '../state/save'
import { isOwnReady, type Step } from '../state/session'
import { TOUCH } from './boxes'
import { Dish } from './Dish'
import { DressArt } from './DressArt'
import { Hearts } from './Hearts'
import { NewColors } from './NewColors'
import { Shelf } from './Shelf'
import { playBack, playChoose, playDone, playDrop, playFull, playNews, playNotYet } from './sounds'
import { PART_NAMES, S } from './strings'
import { useIdleHint } from './useIdleHint'
import { useLater } from './useLater'
import { WishCard } from './WishCard'

interface Props {
  round: Round
  /** Whether the yellow bottle is there. */
  yellow: boolean
  /** The very first dress: a hand shows how. */
  teaching: boolean
  /** There when the screen opens, instead of coming in. */
  first: boolean
  onAdd: (part: Part, drop: Drop) => Step | null
  onTake: (part: Part, index: number) => Save | null
  onFinishOwn: () => Step | null
  /** She has left. */
  onDone: () => void
}

/** From here on, without a touch, help comes. */
const IDLE_MS = 20000
const IDLE_FIRST_MS = 3000
/** So often it may be not right yet before help comes without waiting. */
const HELP_AFTER = 3
/** Her own dress is done when she leaves it alone for so long. */
const OWN_MS = 3000
/** How long each part of the happy end takes. */
const END_MS = { joy: 1900, news: 2800, leave: 500 }

const WONDER = { rotate: [0, -6, -6, 5, 5, 0] }
const SPIN = { rotateY: [0, 0, 360, 360], y: ['0%', '-5%', '-5%', '0%'] }

export function RoundScene({ round: initial, yellow, teaching, first, onAdd, onTake, onFinishOwn, onDone }: Props) {
  const [round, setRound] = useState(initial)
  const [chosen, setChosen] = useState<Part>(partsOf(initial.wish)[0])
  const [fresh, setFresh] = useState<number | null>(null)
  const [refused, setRefused] = useState(0)
  /** She tilts her head, and these parts sway, until something is changed. */
  const [wrong, setWrong] = useState<readonly Part[]>([])
  const [wonders, setWonders] = useState(0)
  const [nudge, setNudge] = useState(false)
  const [end, setEnd] = useState<{ stage: keyof typeof END_MS; colors: DressColors; news: readonly Color[]; score?: Score } | null>(null)
  // Also read between two drawings: a second finger must not pour into a dress that is done.
  const busy = useRef(false)
  const present = useIsPresent()
  const calm = useReducedMotion()
  const own = round.kind === 'own'
  const parts = partsOf(round.wish)

  const finish = ({ colors = {}, news = [], score }: Step) => {
    busy.current = true
    setEnd({ stage: 'joy', colors, news, score })
    playDone()
  }

  const changed = () => {
    setWrong([])
    setNudge(false)
  }

  const pour = (drop: Drop) => {
    if (busy.current) return
    const step = onAdd(chosen, drop)
    if (!step) return
    changed()
    if (step.outcome === 'full') {
      playFull()
      setRefused((n) => n + 1)
      return
    }
    playDrop(drop)
    setFresh(round.dishes[chosen].length)
    if (step.outcome === 'done') {
      // The record already has the next guest in mind; here the last drop still falls.
      setRound({ ...round, shelf: [0, 0, 0, 0], dishes: { ...round.dishes, [chosen]: [...round.dishes[chosen], drop] } })
      finish(step)
      return
    }
    const next = step.save.round!
    setRound(next)
    if (step.outcome === 'notYet') {
      playNotYet()
      setWrong(wrongParts(next))
      setWonders((n) => n + 1)
      setNudge(next.tries >= HELP_AFTER)
    }
  }

  const takeBack = (index: number) => {
    if (busy.current) return
    const drop = round.dishes[chosen][index]
    const save = onTake(chosen, index)
    if (!save?.round) return
    changed()
    setFresh(null)
    playBack(drop)
    setRound(save.round)
  }

  const choose = (part: Part) => {
    if (busy.current || part === chosen) return
    setNudge(false)
    setFresh(null)
    setChosen(part)
    playChoose()
  }

  useLater(present && !end && isOwnReady(round) ? OWN_MS : null, () => {
    const step = onFinishOwn()
    if (step) finish(step)
  }, true)

  useLater(end && present ? END_MS[end.stage] : null, () => {
    if (!end) return
    if (end.stage === 'joy' && end.news.length > 0) {
      playNews()
      setEnd({ ...end, stage: 'news' })
    } else if (end.stage !== 'leave') setEnd({ ...end, stage: 'leave' })
    else onDone()
  })

  const idle = useIdleHint(JSON.stringify([round.dishes, chosen]), teaching ? IDLE_FIRST_MS : IDLE_MS, teaching ? IDLE_FIRST_MS : IDLE_MS)
  // Her own dress is ready as soon as everything is used; there is nothing left to point at.
  const touch = (idle || nudge) && !end && !isOwnReady(round) ? nextTouch(round, chosen) : null

  const colors: DressColors = end?.colors ?? Object.fromEntries(parts.filter((part) => round.dishes[part].length > 0).map((part) => [part, colorOf(mixOf(round.dishes[part]))]))
  const enter = calm ? { opacity: 0 } : { x: '-70%', opacity: 0 }
  return (
    <div className={`round${present ? '' : ' gone-by'}`} aria-hidden={!present}>
      <div className="stage">
        <motion.div
          className="person" initial={first ? false : enter} animate={end?.stage === 'leave' ? (calm ? { opacity: 0 } : { x: '90%', opacity: 0 }) : { x: 0, opacity: 1 }} exit={{ opacity: 0 }}
          transition={{ duration: 0.5, ease: 'easeInOut' }}
        >
          <motion.span
            className="mood" key={end ? 'joy' : wonders} animate={end ? (calm ? { opacity: [1, 0.7, 1] } : SPIN) : wonders > 0 ? WONDER : undefined}
            transition={{ duration: end ? 1.1 : 1.7, ease: 'easeInOut' }}
          >
            <DressArt wearer={round.wearer} colors={colors} asked={end ? [] : parts} chosen={end || parts.length === 1 ? null : chosen} wrong={wrong} />
          </motion.span>
          {present && !end && parts.map((part) => <PartButton key={part} part={part} chosen={part === chosen} hint={touch?.on === 'part' && touch.part === part} onChoose={choose} />)}
          {end?.stage === 'joy' && <Hearts />}
        </motion.div>
        {!own && <WishCard wearer={round.wearer} wish={round.wish} done={end?.colors ?? null} />}
      </div>
      <motion.div className={`desk${end ? ' resting' : ''}`} initial={first ? false : { opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.4 }}>
        <Dish key={chosen} wanted={own ? null : (end ? end.colors[chosen] : round.wish[chosen]) ?? null} drops={round.dishes[chosen]} fresh={fresh} hint={touch?.on === 'dish' ? touch.index : null} refused={refused} busy={end !== null} onTake={takeBack} />
        <Shelf shelf={round.shelf} yellow={yellow} hint={touch?.on === 'bottle' ? touch.drop : null} hand={teaching} busy={end !== null} onPour={pour} />
        {end?.stage === 'joy' && end.score && <Points {...end.score} />}
        {end?.stage === 'news' && <NewColors colors={end.news} />}
      </motion.div>
    </div>
  )
}

/** What the dress was worth, and how many in a row were right at the first go. */
function Points({ points, row }: Score) {
  return (
    <motion.span className="points" initial={{ scale: 0, y: 30 }} animate={{ scale: [0, 1.2, 1], y: 0 }} transition={{ duration: 0.45, delay: 0.25 }}>
      <b>
        +{points}
        <small>{S.points}</small>
      </b>
      {row > 1 && <span>{S.inARow(row)}</span>}
    </motion.span>
  )
}

function PartButton({ part, chosen, hint, onChoose }: { part: Part; chosen: boolean; hint: boolean; onChoose: (part: Part) => void }) {
  const press = usePress(() => onChoose(part))
  const { left, top, width, height } = TOUCH[part]
  const box: CSSProperties = { left: `${left}%`, top: `${top}%`, width: `${width}%`, height: `${height}%` }
  return <button type="button" className={`part-touch${hint ? ' hint' : ''}`} style={box} aria-label={PART_NAMES[part]} aria-pressed={chosen} {...press} />
}
