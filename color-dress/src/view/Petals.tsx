import { motion, useReducedMotion } from 'framer-motion'
import { useState } from 'react'
import { PictureArt } from './PictureArt'

/** Flowers rain on everybody, once or (`lasting`) gently all the time. Where moving things are
 * not wanted, they only appear and fade. */
export function Petals({ lasting = false }: { lasting?: boolean }) {
  const calm = useReducedMotion()
  // Fixed once, or every drawing would throw them somewhere else.
  const [flowers] = useState(() =>
    Array.from({ length: lasting ? 12 : 22 }, (_, i) => ({ left: (i * 41) % 100, delay: lasting ? i * 0.6 : (i % 7) * 0.16, size: 22 + (i % 4) * 6, turn: i % 2 ? 260 : -220, sway: ((i % 5) - 2) * 18 })),
  )
  return (
    <span className="petals" aria-hidden="true">
      {flowers.map(({ left, delay, size, turn, sway }, i) => (
        <motion.span
          key={i} style={{ left: `${left}%`, width: size, height: size }}
          initial={calm ? { y: `${(i * 37) % 100}dvh`, opacity: 0 } : { y: '-10dvh', opacity: 1, rotate: 0 }}
          animate={calm ? { opacity: [0, 1, 0] } : { y: '105dvh', x: [0, sway, -sway, 0], rotate: turn, opacity: [1, 1, 1, 0] }}
          transition={{ duration: lasting ? 7.2 : 3.4, delay, ease: 'linear', repeat: lasting && !calm ? Infinity : 0 }}
        >
          <PictureArt name="flower" emoji="🌸" />
        </motion.span>
      ))}
    </span>
  )
}
