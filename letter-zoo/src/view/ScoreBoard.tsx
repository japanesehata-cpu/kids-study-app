import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { BigButton } from '../lib/BigButton'
import { nameOf } from '../rules/animals'
import { isAlone } from '../rules/score'
import type { Arrival } from '../state/session'
import { AnimalArt } from './AnimalArt'
import { PictureArt } from './PictureArt'
import { playCount, playTotal } from './sounds'
import { S } from './strings'

const FIRST_MS = 600
const EACH_MS = 330
const TOTAL_MS = 500

/** The round counted up, one animal after the other (docs/functional-design.md 3.11). */
export function ScoreBoard({ arrival, onDone }: { arrival: Arrival; onDone: () => void }) {
  const { words, score, best } = arrival
  const record = score > best
  // One step for each, then the total.
  const last = words.length + 1
  const [step, setStep] = useState(0)
  const total = words.slice(0, step).reduce((sum, w) => sum + (w.points ?? 0), 0)
  const done = step === last
  useEffect(() => {
    if (step === last) return
    const timer = setTimeout(() => setStep(step + 1), step === 0 ? FIRST_MS : step < words.length ? EACH_MS : TOTAL_MS)
    return () => clearTimeout(timer)
  }, [step, last, words.length])
  useEffect(() => {
    if (step === last) playTotal(record)
    else if (step > 0) playCount(step, isAlone(words[step - 1].points ?? 0))
    // oxlint-disable-next-line react/exhaustive-deps -- each step sounds once
  }, [step])
  return (
    <div className="score-place">
      <motion.section className="score-board" initial={{ y: '-110%' }} animate={{ y: 0 }} transition={{ type: 'spring', stiffness: 170, damping: 17 }}>
        <p className="score-title">{S.wellDone}</p>
        <p className="score-total" aria-label={S.score(score)}>
          {done && record && (
            <motion.span className="score-crown" initial={{ y: -70, opacity: 0, rotate: -14 }} animate={{ y: 0, opacity: 1, rotate: -8 }} transition={{ type: 'spring', stiffness: 260, damping: 12 }}>
              <PictureArt name="crown" emoji="👑" />
            </motion.span>
          )}
          <motion.b key={done ? 'total' : total} initial={{ scale: done ? 0.7 : 1.15 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 380, damping: done ? 9 : 16 }}>{total}</motion.b>
          <small>{S.points}</small>
        </p>
        <p className={`score-best${record ? ' record' : ''}`}>{done ? (record ? S.record : S.best(best)) : '\u00a0'}</p>
        <ul className="score-words">
          {words.map(({ animal, lang, points = 0 }, i) => (
            <motion.li key={`${animal}-${lang}`} className={i < step ? 'counted' : ''} animate={i < step ? { scale: [1, 1.3, 1], y: [0, -8, 0] } : { scale: 0.86 }} transition={{ duration: 0.32 }}>
              <span className="score-animal"><AnimalArt animal={animal} /></span>
              <span lang={lang}>{nameOf(animal, lang)}</span>
              <b className={isAlone(points) ? '' : 'plain'}>{points}</b>
            </motion.li>
          ))}
        </ul>
        <motion.div initial={false} animate={done ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.8 }} transition={{ delay: done ? 0.5 : 0 }} style={{ pointerEvents: done ? 'auto' : 'none' }} aria-hidden={!done}>
          <BigButton className="main" onClick={onDone}>{S.toZoo}</BigButton>
        </motion.div>
      </motion.section>
    </div>
  )
}
