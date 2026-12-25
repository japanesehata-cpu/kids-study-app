import { AnimatePresence, motion, useAnimationControls } from 'framer-motion'
import { useRef, useState, type PointerEvent, type RefObject } from 'react'
import { SLIP } from '../lib/usePress'
import { ANIMAL_OF, type Animal } from '../rules/friends'
import { isTreat, type Ingredient } from '../rules/ingredients'
import { lookOf } from '../rules/look'
import { LAPS_TO_STIR, TAPS_TO_STIR } from '../rules/stir'
import { FriendArt } from './FriendArt'
import { usePicture } from './pictures'
import { PotArt } from './PotArt'
import { playBubble, playStir } from './sounds'
import { S } from './strings'

interface Props {
  ref: RefObject<HTMLButtonElement | null>
  pot: Ingredient[]
  phase: 'choose' | 'stir' | 'reveal'
  onServe: () => void
}

interface Finger {
  startX: number
  startY: number
  x: number
  y: number
  far: boolean
  /** How much of the stirring this touch has done. */
  stirred: number
}

/** Give it a new key for every soup, so that each starts unstirred. */
export function Pot({ ref, pot, phase, onServe }: Props) {
  const [progress, setProgress] = useState(0)
  const done = useRef(0)
  // Every finger stirs on its own, so that one resting on the pot is in nobody's way.
  const fingers = useRef(new Map<number, Finger>())
  const byPointer = useRef(false)
  const wobble = useAnimationControls()

  const stir = (by: number) => {
    if (phase !== 'stir' || done.current >= 1) return
    const before = done.current
    // Fifths do not always add up to exactly one, which would ask for a sixth tap.
    done.current = before + by > 0.999 ? 1 : before + by
    setProgress(done.current)
    if (Math.floor(before * 8) !== Math.floor(done.current * 8)) playStir(done.current)
    if (done.current >= 1) onServe()
  }

  const tap = (alreadyStirred: number) => {
    if (phase === 'choose') {
      playBubble()
      void wobble.start({ rotate: [0, -7, 6, -3, 0], scaleY: [1, 0.92, 1.06, 0.98, 1], transition: { duration: 0.5 } })
    }
    stir(Math.max(0, 1 / TAPS_TO_STIR - alreadyStirred))
  }

  const forget = (e: PointerEvent) => void fingers.current.delete(e.pointerId)
  const angle = progress * Math.PI * 2 * LAPS_TO_STIR

  return (
    <button
      type="button"
      ref={ref}
      className="soup-pot"
      aria-label={S.pot}
      onPointerDown={(e) => {
        byPointer.current = true
        fingers.current.set(e.pointerId, { startX: e.clientX, startY: e.clientY, x: e.clientX, y: e.clientY, far: false, stirred: 0 })
        e.currentTarget.setPointerCapture?.(e.pointerId)
      }}
      onPointerMove={(e) => {
        const f = fingers.current.get(e.pointerId)
        if (!f) return
        const distance = Math.hypot(e.clientX - f.x, e.clientY - f.y)
        f.x = e.clientX
        f.y = e.clientY
        if (Math.hypot(f.x - f.startX, f.y - f.startY) > SLIP) f.far = true
        // One lap: a child's circle, about a third as wide as the pot.
        const lap = Math.PI * (e.currentTarget.getBoundingClientRect().width || 200) * 0.35
        const by = distance / (lap * LAPS_TO_STIR)
        f.stirred += by
        stir(by)
      }}
      onPointerUp={(e) => {
        const f = fingers.current.get(e.pointerId)
        forget(e)
        if (f && !f.far) tap(f.stirred)
      }}
      onPointerCancel={forget}
      onLostPointerCapture={forget}
      onClick={() => {
        if (byPointer.current) byPointer.current = false
        else tap(0)
      }}
    >
      <motion.span className="soup-pot-body" animate={wobble}>
        <PotArt pot={phase === 'reveal' ? [] : pot} stirred={phase === 'reveal' ? 0 : progress} />
        <AnimatePresence>{phase === 'choose' && pot.length > 0 && isTreat(pot[0]) && <Peek key="peek" animal={ANIMAL_OF[pot[0]]} />}</AnimatePresence>
        {phase === 'stir' && (
          <span className="soup-ladle" style={{ rotate: `${Math.sin(angle) * 26}deg`, translate: `${Math.cos(angle) * 34}% 0` }}>
            <LadleArt />
          </span>
        )}
      </motion.span>
    </button>
  )
}

/** The animal looks out as soon as it has its treat, still without any colour, and dives when the
 * soup is ready to stir. */
function Peek({ animal }: { animal: Animal }) {
  return (
    <span className="soup-peek" data-animal={animal}>
      <motion.span
        className="soup-peek-body"
        initial={{ y: '75%' }}
        animate={{ y: 0, transition: { type: 'spring', stiffness: 260, damping: 15, delay: 0.34 } }}
        exit={{ y: '75%', transition: { duration: 0.25, ease: 'easeIn' } }}
      >
        <FriendArt species={animal} look={lookOf([])} />
      </motion.span>
    </span>
  )
}

function LadleArt() {
  const { url, onError } = usePicture('ladle')
  if (url) return <img src={url} alt="" draggable={false} onError={onError} />
  return (
    <svg viewBox="0 0 60 160" aria-hidden="true">
      <path d="M30 14V120" stroke="#e0a13a" strokeWidth={14} strokeLinecap="round" />
      <path d="M30 14V120" stroke="#ffd98a" strokeWidth={8} strokeLinecap="round" />
      <path d="M30 26q-13-18-21-5 0 11 21 23 21-12 21-23-8-13-21 5z" fill="#ff7fac" stroke="#d94f86" strokeWidth={2.5} />
    </svg>
  )
}
