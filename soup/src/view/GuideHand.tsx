import { motion } from 'framer-motion'
import { useState } from 'react'
import { usePicture } from './pictures'

/** Targets are CSS selectors, looked up when the hand appears. */
export type Gesture = { kind: 'carry'; from: string; to: string } | { kind: 'stir'; at: string } | { kind: 'tap'; at: string }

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

  const lap = Array.from({ length: 13 }, (_, i) => (i / 12) * Math.PI * 2)
  const path =
    gesture.kind === 'carry'
      ? { x: [from.x, from.x, to.x, to.x], y: [from.y, from.y, to.y, to.y], scale: [1.2, 0.95, 0.95, 1.2], opacity: [0, 1, 1, 0] }
      : gesture.kind === 'stir'
        ? { x: lap.map((a) => from.x + Math.cos(a) * 56), y: lap.map((a) => from.y - 10 + Math.sin(a) * 26) }
        : { x: from.x, y: from.y, scale: [1.2, 0.9, 1.2] }
  return (
    <motion.span
      className="soup-hand"
      initial={false}
      animate={path}
      transition={{ duration: gesture.kind === 'tap' ? 1 : 1.9, repeat: Infinity, repeatDelay: gesture.kind === 'carry' ? 0.4 : 0, ease: gesture.kind === 'stir' ? 'linear' : 'easeInOut' }}
    >
      <HandArt />
    </motion.span>
  )
}

function HandArt() {
  const { url, onError } = usePicture('icon-hand')
  if (url) return <img src={url} alt="" draggable={false} onError={onError} />
  return (
    <svg viewBox="0 0 60 70" aria-hidden="true">
      <path
        d="M22 40V12a6 6 0 0 1 12 0v18q14-2 18 4 4 8-1 20-4 12-18 12-12 0-17-9L6 43q0-8 8-6z"
        fill="#ffe3d3"
        stroke="#c98a72"
        strokeWidth={3}
        strokeLinejoin="round"
      />
    </svg>
  )
}
