import { motion, useAnimationControls, useReducedMotion } from 'framer-motion'
import { useEffect } from 'react'
import { CocoArt, type CocoPose } from './CocoArt'
import { FlowerArt } from './FlowerArt'
import { playCue } from './sounds'

interface Props {
  /** Her finger is up: some swipe would open a flower now. She never says which. */
  cue: boolean
  /** The turn whose flower she is happy about, if one has just opened. */
  cheer: { key: number; golden: boolean } | null
  /** Counts the times she was tapped; `smiling` is on for a moment after each. */
  taps: number
  smiling: boolean
  /** How many golden flowers she has been given in this field. */
  golden: number
  petals: number
}

const HOPS = 0.8

/** ココ, watching from below the board. The hedge she stands behind holds the golden flowers. */
export function Coco({ cue, cheer, taps, smiling, golden, petals }: Props) {
  const body = useAnimationControls()
  const reducedMotion = useReducedMotion()
  const pose: CocoPose = cheer || (smiling && !cue) ? 'joy' : cue ? 'cue' : 'stand'
  const cheerKey = cheer?.key
  const spins = cheer?.golden === true && !reducedMotion

  useEffect(() => {
    if (pose === 'cue') playCue()
  }, [pose])
  useEffect(() => {
    if (cheerKey === undefined) return
    void body.start(
      spins
        ? { y: [0, -20, 0, -20, 0], rotateY: [0, 0, 0, 180, 360], transition: { duration: HOPS }, transitionEnd: { rotateY: 0 } }
        : { y: [0, -16, 0], transition: { duration: HOPS / 2 } },
    )
  }, [body, cheerKey, spins])
  useEffect(() => {
    if (taps > 0) void body.start({ y: [0, -12, 0], rotate: [0, -6, 6, 0], transition: { duration: 0.45 } })
  }, [body, taps])

  return (
    <div className={`coco ${pose}`} aria-hidden="true">
      <div className="coco-frame">
        <motion.div animate={body}>
          <div className="coco-body">
            <CocoArt pose={pose} />
          </div>
        </motion.div>
      </div>
      {pose === 'cue' && [0, 1, 2].map((i) => <span key={i} className="coco-star star" />)}
      <svg className="hedge" viewBox="0 0 120 34" preserveAspectRatio="none">
        <path d="M9 31Q-3 30 2 20 2 9 14 11 20 1 33 7 45-1 57 6 70-1 82 7 97 1 105 11 118 9 118 20 123 30 111 31 103 35 94 32 82 36 70 32 58 36 46 32 34 36 24 32 15 35 9 31z" fill="#a9dba0" stroke="#86c48d" strokeWidth={1.5} />
      </svg>
      {Array.from({ length: golden }, (_, i) => (
        <motion.span
          key={i}
          className="given"
          style={{ left: `${((i + 0.5) / Math.max(golden, 4)) * 100}%`, bottom: i % 2 ? -6 : 1 }}
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', delay: 1.1 }}
        >
          <FlowerArt petals={petals} golden />
        </motion.span>
      ))}
    </div>
  )
}
