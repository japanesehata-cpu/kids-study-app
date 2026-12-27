import { motion, useReducedMotion, type TargetAndTransition } from 'framer-motion'
import type { CSSProperties } from 'react'
import type { Field } from '../rules/walk'
import type { Gift } from '../rules/town'
import { Cat } from './Cat'
import { GiftArt } from './GiftArt'
import { IconArt } from './IconArt'
import { PictureArt } from './PictureArt'
import { facingOf, facings, fieldPlace, flightOf, landing, meeting, standSpot, type Spot } from './geometry'
import type { Pose } from './pictures'
import { BACK_MS, FLIGHT_MS, HOP_MS, LEAP_MS, type Walking } from './useWalk'

const STOPPED: Record<string, Pose> = { pond: 'wet', rock: 'dizzy', edge: 'wobble', lost: 'wonder', missing: 'wonder', passed: 'wonder' }
const TAIL = 7

export function Walker({ field, walking, carried }: { field: Field; walking: Walking | null; carried: Gift[] }) {
  const calm = useReducedMotion()
  const phase = walking?.phase ?? 'rest'
  const step = walking?.run.steps[walking.at]
  const spot = step ? landing(field, step) : standSpot(field, field.start)
  // Beside the friend, not in front.
  const here = phase === 'give' || phase === 'flight' ? { ...spot, x: spot.x + meeting(field, field.goal)[0] } : spot
  const along = (spots: Spot[]) => ({ left: spots.map((s) => fieldPlace(field, s).left), top: spots.map((s) => fieldPlace(field, s).top) })
  const flight = flightOf(field, here)
  const flies = phase === 'flight' && !calm
  const end = walking?.run.end ?? 'arrived'
  const pose: Pose = phase === 'walk' ? 'hop' : phase === 'stop' || phase === 'back' ? STOPPED[end] : phase === 'give' ? 'joy' : phase === 'flight' ? 'fly' : 'stand'

  const seconds = step?.jump ? LEAP_MS / 1000 : HOP_MS / 1000
  const travel = flies
    ? { animate: { ...along(flight), scaleX: facings(flight) }, transition: { duration: FLIGHT_MS / 1000, ease: 'easeInOut' as const } }
    : { animate: { ...fieldPlace(field, here), scaleX: phase === 'walk' ? facingOf(step) : 1 }, transition: { duration: phase === 'walk' ? seconds : phase === 'give' ? 0.25 : 0, ease: 'linear' as const, scaleX: { duration: 0 } } }

  const moves = {
    rest: { initial: { scale: 0 }, animate: { scale: 1, y: '0%', rotate: 0 }, transition: { type: 'spring' as const, stiffness: 300, damping: 16 } },
    walk: { initial: { y: '0%' }, animate: { y: ['0%', step?.jump ? '-78%' : '-30%', '0%'], rotate: step?.jump ? [0, -8, 6, 0] : 0 }, transition: { duration: seconds, ease: 'easeInOut' as const } },
    stop: { initial: false as const, animate: STOP_MOVES[end] ?? {}, transition: { duration: 1.1 } },
    back: { initial: false as const, animate: { scale: 0, rotate: 360 }, transition: { duration: BACK_MS / 1000 } },
    give: { initial: false as const, animate: { y: ['0%', '-22%', '0%', '-22%', '0%', '-12%', '0%'] }, transition: { duration: 1.5, delay: 0.25 } },
    flight: { initial: false as const, animate: calm ? { scale: [1, 1.25, 1] } : { rotate: [0, -8, 8, 0] }, transition: { duration: FLIGHT_MS / 1000 } },
  }
  const move = moves[phase]
  return (
    <>
      {flies && Array.from({ length: TAIL }, (_, i) => (
        <motion.span
          key={i} className="tail-star" aria-hidden="true" initial={{ opacity: 0 }}
          animate={{ ...along(flight), opacity: [0, 1, 1, 1, 0], scale: 1 - i * 0.1, rotate: 200 }}
          transition={{ duration: FLIGHT_MS / 1000 - 0.35, delay: 0.08 + i * 0.05, ease: 'easeInOut' }}
        >
          <IconArt icon="sparkle" />
        </motion.span>
      ))}
      <motion.div className="walker" data-phase={phase} initial={false} animate={travel.animate} transition={travel.transition} aria-hidden="true">
        <motion.span key={phase === 'walk' ? `walk-${walking!.at}` : phase} className={`walker-body ${phase}`} initial={move.initial} animate={move.animate} transition={move.transition}>
          <Cat pose={pose} />
        </motion.span>
        {(phase === 'walk' || phase === 'stop') && carried.map((gift, i) => (
          <motion.span key={gift} className="carried" style={{ '--n': i } as CSSProperties} initial={{ scale: 1.9 }} animate={{ scale: 1 }}>
            <GiftArt gift={gift} />
          </motion.span>
        ))}
        {phase === 'stop' && end === 'pond' && <Splash />}
        {phase === 'back' && <span className="swirl"><PictureArt name="icon-sparkle" emoji="✨" /></span>}
      </motion.div>
    </>
  )
}

const STOP_MOVES: Record<string, TargetAndTransition> = {
  pond: { y: ['18%', '4%', '10%', '6%', '8%'], rotate: [0, -5, 5, -3, 0] },
  rock: { rotate: [0, 14, -10, 8, -5, 0], y: ['-12%', '0%', '0%'] },
  edge: { rotate: [0, 18, -14, 14, -10, 0] },
  lost: { rotate: [0, -7, 0, 7, 0] },
  missing: { rotate: [0, -7, 0, 7, 0] },
  passed: { rotate: [0, -7, 0, 7, 0] },
}

function Splash() {
  return (
    <>
      {Array.from({ length: 9 }, (_, i) => {
        const angle = Math.PI * (0.1 + (i / 8) * 0.8)
        return (
          <motion.span
            key={i} className="splash" initial={{ x: 0, y: 0, opacity: 1, scale: 0.6 }}
            animate={{ x: Math.cos(angle) * 62, y: [0, -Math.sin(angle) * 74, 14], opacity: [1, 1, 0], scale: 1 }}
            transition={{ duration: 0.8, delay: (i % 3) * 0.05, ease: 'easeOut' }}
          />
        )
      })}
    </>
  )
}
