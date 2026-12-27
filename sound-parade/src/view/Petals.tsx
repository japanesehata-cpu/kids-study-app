import { motion } from 'framer-motion'
import { useState } from 'react'
import { PictureArt } from './PictureArt'

/** Flowers rain on the whole parade. */
export function Petals() {
  // Fixed once, or every drawing would throw them somewhere else.
  const [flowers] = useState(() =>
    Array.from({ length: 22 }, (_, i) => ({ left: (i * 41) % 100, delay: (i % 7) * 0.16, size: 22 + (i % 4) * 6, turn: i % 2 ? 260 : -220, sway: ((i % 5) - 2) * 18 })),
  )
  return (
    <span className="petals" aria-hidden="true">
      {flowers.map(({ left, delay, size, turn, sway }, i) => (
        <motion.span
          key={i} style={{ left: `${left}%`, width: size, height: size }}
          initial={{ y: '-10dvh', opacity: 1, rotate: 0 }} animate={{ y: '105dvh', x: [0, sway, -sway, 0], rotate: turn, opacity: [1, 1, 1, 0] }}
          transition={{ duration: 3.4, delay, ease: 'linear' }}
        >
          <PictureArt name="flower" emoji="🌸" />
        </motion.span>
      ))}
    </span>
  )
}
