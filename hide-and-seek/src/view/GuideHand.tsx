import { motion } from 'framer-motion'
import { useState } from 'react'
import { IconArt } from './IconArt'

/** Shows with a tapping hand what can be touched next. It never takes a touch itself. Give it
 * a new key for a new place. */
export function GuideHand({ at }: { at: string }) {
  // Everything it can point at is on screen before the hand is.
  const [point] = useState(() => {
    const r = document.querySelector(at)?.getBoundingClientRect()
    return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null
  })
  if (!point) return null
  return (
    <motion.span
      className="guide-hand" initial={false} animate={{ ...point, scale: [1.2, 0.9, 1.2] }}
      transition={{ duration: 1, repeat: Infinity, ease: 'easeInOut' }}
    >
      <IconArt icon="hand" />
    </motion.span>
  )
}
