import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { BigButton } from '../lib/BigButton'
import type { Dress } from '../state/save'
import { pointsOf } from '../state/session'
import { DressArt } from './DressArt'
import { PictureArt } from './PictureArt'
import { playCount, playTotal } from './sounds'
import { S } from './strings'

const FIRST_MS = 800
const NEXT_MS = 480

/** What the five dresses were worth (docs/functional-design.md 3.12): counted one after the
 * other, each on the lady who wears it. `beaten`: the best until now. */
export function ScoreBoard({ guests, beaten, onDone }: { guests: readonly Dress[]; beaten: number; onDone: () => void }) {
  const total = pointsOf(guests)
  const record = total > beaten
  const [counted, setCounted] = useState(0)
  const done = counted > guests.length
  useEffect(() => {
    if (done) return
    const timer = setTimeout(() => setCounted(counted + 1), counted === 0 ? FIRST_MS : NEXT_MS)
    return () => clearTimeout(timer)
  }, [counted, done])
  useEffect(() => {
    if (done) playTotal(record)
    else if (counted > 0) playCount(counted - 1)
    // oxlint-disable-next-line react/exhaustive-deps -- each step sounds once
  }, [counted])
  return (
    <div className="score-place">
      <motion.section className="score-board" initial={{ y: '-110%' }} animate={{ y: 0 }} transition={{ type: 'spring', stiffness: 170, damping: 17 }}>
        {done && record && (
          <motion.span className="score-crown" initial={{ y: -70, opacity: 0, rotate: -14 }} animate={{ y: 0, opacity: 1, rotate: -8 }} transition={{ type: 'spring', stiffness: 260, damping: 12 }}>
            <PictureArt name="crown" emoji="👑" />
          </motion.span>
        )}
        <p className="score-title">{S.ready}</p>
        <div className="score-dresses">
          {guests.map(({ wearer, colors, points }, i) => (
            <motion.span key={wearer} className="score-dress" initial={false} animate={i < counted ? { opacity: 1, y: ['0%', '-9%', '0%'] } : { opacity: 0.35, y: '0%' }} transition={{ duration: 0.35 }}>
              <span className="score-wearer"><DressArt wearer={wearer} colors={colors} /></span>
              <b>{i < counted ? points : '\u00a0'}</b>
            </motion.span>
          ))}
        </div>
        <p className="score-total" aria-label={`${total}${S.points}`}>
          <motion.b key={counted} initial={{ scale: done ? 0.7 : 1.12 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 380, damping: done ? 9 : 16 }}>{pointsOf(guests.slice(0, counted))}</motion.b>
          <small>{S.points}</small>
        </p>
        <p className={`score-best${record ? ' record' : ''}`}>{done ? (record ? S.record : S.best(beaten)) : '\u00a0'}</p>
        <motion.div initial={false} animate={done ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.8 }} transition={{ delay: done ? 0.4 : 0 }} style={{ pointerEvents: done ? 'auto' : 'none' }} aria-hidden={!done}>
          <BigButton className="main" onClick={onDone}>{S.dance}</BigButton>
        </motion.div>
      </motion.section>
    </div>
  )
}
