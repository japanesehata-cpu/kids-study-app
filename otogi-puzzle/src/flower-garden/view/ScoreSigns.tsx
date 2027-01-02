import { AnimatePresence, motion } from 'framer-motion'
import { LAP_EVERY, run } from '../rules/golden'
import { flowerPoints } from '../rules/score'
import type { Board } from '../rules/types'
import { ButterflyArt } from './PieceArt'
import { S } from './strings'

/** On the board's upper edge: the points so far, and the seat of the butterfly that three
 * golden flowers in a row bring. */
export function ScoreSigns({ board }: { board: Board }) {
  const points = flowerPoints(board)
  const inRow = run(board.golden)
  const lit = inRow === 0 ? 0 : ((inRow - 1) % LAP_EVERY) + 1
  return (
    <div className="signs">
      <div className="sign score" aria-label={S.score(points)}>
        <motion.strong key={points} initial={{ scale: points > 0 ? 1.45 : 1 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 12, delay: points > 0 ? 0.5 : 0 }}>
          {points}
        </motion.strong>
        <small>{S.points}</small>
      </div>
      <div className={`sign seat${board.helper ? ' taken' : ''}`} aria-hidden="true">
        {Array.from({ length: LAP_EVERY }, (_, i) => (
          <i key={i} className={i < lit ? 'lit' : ''} />
        ))}
        <span className="seat-butterfly">
          <AnimatePresence initial={false}>
            {board.helper ? (
              <motion.span key="here" className="butterfly-here" initial={{ x: 90, y: -120, rotate: 25 }} animate={{ x: 0, y: 0, rotate: 0 }} exit={{ y: 120, opacity: 0 }} transition={{ duration: 1, delay: 0.7, ease: 'easeOut' }}>
                <span className="butterfly-flutter">
                  <ButterflyArt />
                </span>
              </motion.span>
            ) : (
              <span key="empty" className="butterfly-shadow">
                <ButterflyArt />
              </span>
            )}
          </AnimatePresence>
        </span>
      </div>
    </div>
  )
}
