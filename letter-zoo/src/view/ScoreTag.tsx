import { motion } from 'framer-motion'
import { S } from './strings'

/** The points so far, on a sign of its own between the buttons. */
export function ScoreTag({ score }: { score: number }) {
  return (
    <p className="score-tag" aria-label={S.score(score)}>
      <motion.b key={score} initial={{ scale: score > 0 ? 1.7 : 1 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 12, delay: score > 0 ? 0.5 : 0 }}>
        {score}
      </motion.b>
      <small>{S.points}</small>
    </p>
  )
}
