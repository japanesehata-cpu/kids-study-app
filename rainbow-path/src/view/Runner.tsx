import { motion, useReducedMotion } from 'framer-motion'
import type { CSSProperties } from 'react'
import type { Size } from '../rules/road'
import type { Way } from '../rules/round'
import { IconStar } from './StarArt'
import { Unicorn } from './Unicorn'
import { facings, gateSpot, stagePlace, startSpot, wayPoints, type Spot } from './geometry'
import type { Mane } from './pictures'
import { S } from './strings'
import { BACK_MS, ENTER_MS, FLIGHT_MS, STRIDE_MS, type Phase } from './useRun'

interface Props {
  size: Size
  from: number
  mane: Mane
  way: Way | null
  phase: Phase | null
  /** Delays the flight of the second twin a little. */
  index: number
  onGo: () => void
}

const TAIL = 7

export function Runner({ size, from, mane, way, phase, index, onGo }: Props) {
  const calm = useReducedMotion()
  const points = way ? wayPoints(size, way) : [startSpot(from)]
  const looks = facings(points)
  const last = points[points.length - 1]
  const along = (spots: Spot[]) => ({ left: spots.map((s) => stagePlace(size, s).left), top: spots.map((s) => stagePlace(size, s).top) })
  const flight = flightOf(size, last)

  const moves = {
    rest: { animate: { ...along([points[0]]), scaleX: 1, scale: 1, rotate: 0, opacity: 1 }, transition: { duration: 0 } },
    run: { animate: { ...along(points), scaleX: looks }, transition: { duration: ((points.length - 1) * STRIDE_MS) / 1000, ease: 'linear' as const } },
    peek: { animate: way?.reached ? {} : { rotate: [0, 14, 10, 14, 0].map((r) => r * looks[looks.length - 1]) }, transition: { duration: 1 } },
    back: {
      animate: { ...along([...points].reverse()), scaleX: -looks[looks.length - 1] },
      transition: { duration: BACK_MS / 1000, ease: 'easeInOut' as const, scaleX: { duration: 0.1 } },
    },
    flight: calm
      ? { animate: { scale: [1, 1.25, 1] }, transition: { duration: FLIGHT_MS / 1000 } }
      : { animate: { ...along(flight), scaleX: facings(flight) }, transition: { duration: FLIGHT_MS / 1000 - index * 0.15, delay: index * 0.15, ease: 'easeInOut' as const } },
    enter: { animate: { ...along([last, gateSpot(size, way?.gate.to ?? 0)]), scale: [1, 0.55], opacity: [1, 1, 0] }, transition: { duration: ENTER_MS / 1000 } },
  }
  const move = moves[phase ?? 'rest']
  return (
    <>
      {phase === 'flight' && !calm && Array.from({ length: TAIL }, (_, i) => (
        <motion.span
          key={i} className="tail-star" aria-hidden="true" initial={{ opacity: 0 }}
          animate={{ ...along(flight), opacity: [0, 1, 1, 1, 0], scale: 1 - i * 0.1, rotate: 200 }}
          transition={{ duration: FLIGHT_MS / 1000 - 0.35, delay: index * 0.15 + 0.06 + i * 0.05, ease: 'easeInOut' }}
        >
          <IconStar />
        </motion.span>
      ))}
      <motion.div className={`runner ${phase ?? 'rest'}`} initial={false} animate={move.animate} transition={move.transition} style={{ '--late': `${index * 0.6}s` } as CSSProperties}>
        <button type="button" className="runner-button" aria-label={S.go} onPointerDown={onGo} onClick={(e) => e.detail === 0 && onGo()}>
          <Unicorn mane={mane} pose={phase === 'peek' || phase === null ? 'look' : phase === 'flight' ? 'joy' : 'run'} />
        </button>
      </motion.div>
    </>
  )
}

/** Once around the whole stage. */
function flightOf({ cols, rows }: Size, from: Spot): Spot[] {
  const [left, right, top, bottom] = [cols * 0.12, cols * 0.88, rows * 0.02, rows * 0.9]
  const middle = cols / 2
  return [
    from, { x: right, y: bottom }, { x: right, y: rows / 2 }, { x: right - 0.2, y: top + 0.3 }, { x: middle, y: top },
    { x: left + 0.2, y: top + 0.3 }, { x: left, y: rows / 2 }, { x: left + 0.3, y: bottom }, { x: middle, y: rows * 0.95 }, from,
  ]
}
