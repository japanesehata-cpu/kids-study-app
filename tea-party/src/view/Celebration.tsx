import { motion } from 'framer-motion'
import { Confetti } from './Confetti'
import { IconArt } from './IconArt'
import { CHEERS, TOGETHER_MS } from './cheers'

/** Hearts rise from a guest who cheers. */
export function CheerHearts({ seat }: { seat: number }) {
  return (
    <span className="cheer-hearts" aria-hidden="true">
      {Array.from({ length: 4 }, (_, i) => (
        <motion.span
          key={i}
          style={{ left: `${8 + i * 24}%` }}
          initial={{ y: 0, scale: 0, opacity: 0 }}
          animate={{ y: [0, -46 - (i % 2) * 26], scale: [0.3, 1.15, 1], opacity: [0, 1, 0] }}
          transition={{ duration: 1.5, delay: CHEERS[seat % CHEERS.length][0] / 1000 + i * 0.22, repeat: 4, repeatDelay: 0.4 }}
        >
          <IconArt icon="heart" />
        </motion.span>
      ))}
    </span>
  )
}

const SPARKLES = [[8, 60], [90, 56], [35, 3], [65, 2], [96, 34], [34, 92], [68, 94], [4, 88], [96, 86]]

/** For the table that has just been laid. */
export function Celebration() {
  return (
    <>
      <span className="table-sparkles" aria-hidden="true">
        {SPARKLES.map(([left, top], i) => (
          <motion.span
            key={i}
            style={{ left: `${left}%`, top: `${top}%` }}
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: [0, 1.2, 0], opacity: [0, 1, 0], rotate: [0, 50] }}
            transition={{ duration: 1, delay: i * 0.14, repeat: 4, repeatDelay: 0.5 }}
          >
            <IconArt icon="sparkle" />
          </motion.span>
        ))}
      </span>
      <Confetti delay={TOGETHER_MS / 1000 - 0.6} />
    </>
  )
}
