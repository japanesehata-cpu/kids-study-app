import { motion, useReducedMotion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { BigButton } from '../../shared/BigButton'
import { flowerGoal } from '../rules/fields'
import { towardsNext } from '../rules/residents'
import { flowerPoints, pointsOf, roomPoints } from '../rules/score'
import type { Board } from '../rules/types'
import { arrivalsOf, type Finished } from '../state/session'
import { Arrival } from './Arrival'
import { Dancers, PetalRain } from './Celebration'
import { FlowerArt } from './FlowerArt'
import { IconArt } from './IconArt'
import { ResidentArt } from './ResidentArt'
import { pictureSrc } from './pictures'
import { playComplete, playCount, playDance, playRecord, playTotal } from './sounds'
import { S } from './strings'

/* The end of a field (docs/functional-design.md 3.17): flower by flower the points are added
 * up, and only then comes whatever there is to celebrate. */

const FIRST_MS = 650
const FLOWER_MS = 210
const ROOM_MS = 600
const TOTAL_MS = 650
/** For the fanfare of a filled field to be heard before somebody moves in. */
const CHEER_MS = 1100
const MEET_MS = 900

interface Props {
  board: Board
  finished: Finished
  /** Before this ends the screen cannot be seen yet. */
  delayMs: number
  onNext: () => void
  onGarden: () => void
}

export function Result({ board, finished, delayMs, onNext, onGarden }: Props) {
  const { filled, score, record, guest } = finished
  const reducedMotion = useReducedMotion()
  const values = pointsOf(board.golden)
  const flowers = values.length
  const room = roomPoints(board)
  // One step for every flower, then the empty cells, the total, those who move in and the buttons.
  const total = flowers + 1
  const [step, setStep] = useState(0)
  const counted = flowerPoints({ golden: board.golden.slice(0, step) }) + (step > flowers ? room : 0)

  useEffect(() => {
    if (step === total + 2) return
    const wait = step === 0 ? delayMs + FIRST_MS : step < flowers ? FLOWER_MS : step === flowers ? (room > 0 ? ROOM_MS : FLOWER_MS) : step === total ? TOTAL_MS : filled || record ? CHEER_MS : MEET_MS
    const timer = setTimeout(() => setStep(step + 1), wait)
    return () => clearTimeout(timer)
  }, [step, total, flowers, room, delayMs, filled, record])

  const arrivals = arrivalsOf(finished)
  /** How many of them the child has welcomed. */
  const [welcomed, setWelcomed] = useState(0)
  useEffect(() => {
    if (step > 0 && step <= flowers) playCount(step, values[step - 1])
    else if (step === total && room > 0) playCount(step, room)
    else if (step === total + 1) {
      if (guest) playDance(guest)
      else if (filled) playComplete()
      else playTotal()
      if (record) playRecord(filled)
    }
    // Each step sounds once, and everything else here stays the same for as long as this is open.
    // oxlint-disable-next-line react/exhaustive-deps
  }, [step])

  const summed = step > total
  const met = step === total + 2
  const done = met && welcomed === arrivals.length
  const left = flowerGoal(board.field) - board.bloomed
  return (
    <motion.div className={`overlay result${guest && summed ? ' dance' : ''}`} style={{ backgroundImage: `url(${pictureSrc('garden')})` }} initial={{ opacity: 0, pointerEvents: 'none' }} animate={{ opacity: 1, transitionEnd: { pointerEvents: 'auto' } }} transition={{ delay: delayMs / 1000, duration: 0.3 }}>
      {!reducedMotion && summed && (filled || record) && <PetalRain guest={guest} />}
      <p className={`result-title${guest && summed ? ' one-line' : ''}`}>{!filled ? S.left(left) : guest && summed ? S.danceWith(S.guests[guest]) : S.complete}</p>

      <div className="score-sign">
        <div className="total" aria-label={S.score(score)}>
          {summed && record && (
            <motion.span className="total-crown" initial={{ y: reducedMotion ? 0 : -90, opacity: 0, rotate: -12 }} animate={{ y: 0, opacity: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 13, delay: 0.1 }}>
              <IconArt icon="crown" />
            </motion.span>
          )}
          <motion.span key={summed ? 'total' : counted} className="total-number" initial={{ scale: summed ? 0.7 : 1.16 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 380, damping: summed ? 9 : 16 }}>
            {counted}
          </motion.span>
          <small>{S.points}</small>
        </div>
        <p className={`best${record ? ' record' : ''}`}>{summed ? (record ? S.record : S.best(finished.best)) : ' '}</p>

        <div className="bouquet">
          {board.golden.map((golden, i) => (
            <motion.span key={i} className={`flower${i < step ? ' counted' : ''}`} animate={i < step ? { scale: [1, 1.45, 1], y: [0, -8, 0] } : { scale: 0.82, y: 0 }} transition={{ duration: 0.3 }}>
              <FlowerArt petals={board.target} golden={golden} />
              <small className={golden ? 'golden' : ''}>{values[i]}</small>
            </motion.span>
          ))}
          {room > 0 && (
            <motion.span className={`room${step > flowers ? ' counted' : ''}`} animate={step > flowers ? { scale: [1, 1.2, 1] } : { scale: 0.9 }} transition={{ duration: 0.3 }}>
              {S.room}
              <small className="golden">{room}</small>
            </motion.span>
          )}
        </div>
      </div>

      <Dancers key={summed ? 'after' : 'before'} guest={summed ? guest : null} still={reducedMotion === true} pose={summed && (filled || record) ? 'joy' : 'stand'} />
      <ComingNext finished={finished} arrivals={arrivals} filling={summed} done={done} />

      <motion.div className="result-buttons" initial={false} animate={done ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.8 }} style={{ pointerEvents: done ? 'auto' : 'none' }} aria-hidden={!done}>
        <BigButton className="main" onClick={onNext}>
          {filled ? S.goOn : S.again}
        </BigButton>
        <BigButton onClick={onGarden}>{S.seeGarden}</BigButton>
      </motion.div>
      {met && !done && <Arrival key={welcomed} index={arrivals[welcomed]} onWelcome={() => setWelcomed(welcomed + 1)} />}
    </motion.div>
  )
}

/** Who is on the way, as a shadow, and how near; then those who have just moved in. */
function ComingNext({ finished, arrivals, filling, done }: { finished: Finished; arrivals: number[]; filling: boolean; done: boolean }) {
  const before = towardsNext(finished.pointsBefore)
  if (!before) return null
  const after = towardsNext(finished.pointsBefore + finished.score)
  const moves = arrivals.length > 0
  const share = (next: { have: number; need: number }) => next.have / next.need
  const now = filling ? (moves || !after ? 1 : share(after)) : share(before)
  if (moves && done) {
    return (
      <div className="coming">
        {arrivals.map((index, i) => (
          <motion.span key={index} className="coming-one" animate={{ y: [0, -12, 0], rotate: [0, -5, 5, 0] }} transition={{ duration: 0.7, repeat: Infinity, repeatDelay: 1, delay: i * 0.25 }}>
            <ResidentArt index={index} />
          </motion.span>
        ))}
      </div>
    )
  }
  return (
    <div className="coming">
      <span className="coming-one">
        <ResidentArt index={before.index} shadow />
      </span>
      <span className="coming-text">
        <span className="coming-bar">
          <i style={{ transform: `scaleX(${now})` }} />
        </span>
        {/* Its place is kept while the points are still being counted. */}
        <small style={{ visibility: filling && !moves ? 'visible' : 'hidden' }}>{S.nextComes(after ? after.need - after.have : 0)}</small>
      </span>
    </div>
  )
}
