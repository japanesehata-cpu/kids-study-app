import { motion } from 'framer-motion'
import { nameOf } from '../rules/animals'
import type { Board, Word } from '../rules/board'
import { isAlone } from '../rules/score'
import { AnimalArt } from './AnimalArt'
import { middleOf } from './geometry'

export const POP_MS = 1700

/** The animal jumps out from among its letters. It lies over the board without taking touches. */
export function PopOut({ board, word, points }: { board: Board; word: Word; points: number }) {
  const middles = word.path.map((cell) => middleOf(board, cell))
  const mean = (of: 'x' | 'y') => middles.reduce((sum, p) => sum + p[of], 0) / middles.length
  // Wholly on the board, wherever the letters are.
  const inside = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n))
  return (
    <motion.div
      className="pop-out" aria-hidden="true"
      style={{ left: `${inside(mean('x'), 30, 70)}%`, top: `${inside(mean('y'), 42, 66)}%` }}
      initial={{ scale: 0, y: 40 }}
      animate={{ scale: [0, 1.15, 1, 1, 0.2], y: [40, -30, 0, 0, -160], rotate: [0, -6, 4, 0, 0], opacity: [1, 1, 1, 1, 0] }}
      transition={{ duration: POP_MS / 1000, times: [0, 0.16, 0.28, 0.82, 1], ease: 'easeOut' }}
    >
      <AnimalArt animal={word.animal} />
      <span className="pop-name" lang={word.lang}>{nameOf(word.animal, word.lang)}</span>
      <motion.b className={`pop-points${isAlone(points) ? '' : ' plain'}`} initial={{ scale: 0 }} animate={{ scale: [0, 1.5, 1] }} transition={{ delay: 0.35, duration: 0.35 }}>+{points}</motion.b>
    </motion.div>
  )
}
