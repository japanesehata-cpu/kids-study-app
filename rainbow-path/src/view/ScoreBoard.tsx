import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { BigButton } from '../lib/BigButton'
import type { Arrival } from '../state/session'
import { PictureArt } from './PictureArt'
import { IconStar } from './StarArt'
import { playCount, playTotal } from './sounds'
import { S } from './strings'

const STEPS_MS = [700, 600, 600]

/** What the road was worth (docs/functional-design.md 3.11): first itself, then the bonus,
 * then both together. */
export function ScoreBoard({ arrival, onDone }: { arrival: Arrival; onDone: () => void }) {
  const { kind, score, best } = arrival
  const record = score.total > best
  const [step, setStep] = useState(0)
  const done = step === STEPS_MS.length
  useEffect(() => {
    if (step === STEPS_MS.length) return
    const timer = setTimeout(() => setStep(step + 1), STEPS_MS[step])
    return () => clearTimeout(timer)
  }, [step])
  useEffect(() => {
    if (step === STEPS_MS.length) playTotal(record)
    else if (step === 1 || (step === 2 && score.bonus > 0)) playCount(step)
    // oxlint-disable-next-line react/exhaustive-deps -- each step sounds once
  }, [step])
  const shown = step === 0 ? 0 : step === 1 ? score.road : score.total
  const line = (at: number) => ({ initial: false as const, animate: step >= at ? { opacity: 1, scale: [1.15, 1] } : { opacity: 0, scale: 1 }, transition: { duration: 0.3 } })
  return (
    <div className="score-place">
      <motion.section className="score-board" initial={{ y: '-110%' }} animate={{ y: 0 }} transition={{ type: 'spring', stiffness: 170, damping: 17 }}>
        {done && record && (
          <motion.span className="score-crown" initial={{ y: -70, opacity: 0, rotate: -14 }} animate={{ y: 0, opacity: 1, rotate: -8 }} transition={{ type: 'spring', stiffness: 260, damping: 12 }}>
            <PictureArt name="crown" emoji="👑" />
          </motion.span>
        )}
        <p className="score-title">{S.arrived}</p>
        <p className="score-total" aria-label={S.score(score.total)}>
          <motion.b key={done ? 'total' : shown} initial={{ scale: done ? 0.7 : 1.15 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 380, damping: done ? 9 : 16 }}>{shown}</motion.b>
          <small>{S.points}</small>
        </p>
        <p className={`score-best${record ? ' record' : ''}`}>{done ? (record ? S.record : S.best(best)) : '\u00a0'}</p>
        <div className="score-lines">
          <motion.p {...line(1)}><span>{kind === 'stars' ? S.starPoints : S.roadPoints}</span><b>{score.road}</b></motion.p>
          {score.bonus > 0 && (
            <motion.p className="row" {...line(2)}>
              <span><i className="row-star"><IconStar /></i>{score.row === 1 ? S.firstRun : S.inARow(score.row)}</span><b>+{score.bonus}</b>
            </motion.p>
          )}
        </div>
        <motion.div initial={false} animate={done ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.8 }} transition={{ delay: done ? 0.4 : 0 }} style={{ pointerEvents: done ? 'auto' : 'none' }} aria-hidden={!done}>
          <BigButton className="main" onClick={onDone}>{S.toIsland}</BigButton>
        </motion.div>
      </motion.section>
    </div>
  )
}
