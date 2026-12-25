import { motion } from 'framer-motion'
import { useState } from 'react'
import { IconArt } from './IconArt'

/** Targets are CSS selectors, looked up when the hand appears. */
export type Gesture = { kind: 'carry'; from: string; to: string } | { kind: 'tap'; at: string }

interface Point {
  x: number
  y: number
}

const find = (selector: string): Point | null => {
  const r = document.querySelector(selector)?.getBoundingClientRect()
  return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null
}

/** Shows with a moving hand what can be done next. It never takes a touch itself. Give it a
 * new key for a new gesture. */
export function GuideHand({ gesture }: { gesture: Gesture }) {
  // Everything it can point at is on screen before the hand is.
  const [points] = useState(() => {
    const from = find(gesture.kind === 'carry' ? gesture.from : gesture.at)
    const to = gesture.kind === 'carry' ? find(gesture.to) : from
    return from && to ? [from, to] : null
  })
  if (!points) return null
  const [from, to] = points

  const path =
    gesture.kind === 'carry'
      ? { x: [from.x, from.x, to.x, to.x], y: [from.y, from.y, to.y, to.y], scale: [1.2, 0.95, 0.95, 1.2], opacity: [0, 1, 1, 0] }
      : { x: from.x, y: from.y, scale: [1.2, 0.9, 1.2] }
  return (
    <motion.span
      className="guide-hand"
      initial={false}
      animate={path}
      transition={{ duration: gesture.kind === 'tap' ? 1 : 1.9, repeat: Infinity, repeatDelay: gesture.kind === 'carry' ? 0.4 : 0, ease: 'easeInOut' }}
    >
      <IconArt icon="hand" />
    </motion.span>
  )
}
