import { animate, motion, useMotionValue, useReducedMotion, useTransform, wrap } from 'framer-motion'
import { useEffect } from 'react'
import type { Place } from '../rules/company'
import { pictureUrl } from './pictures'

/** In parts of the whole strip per second. */
const SPEED = 2.4
/** The picture, its mirror image and the picture again: after two of the three it repeats. */
const PERIOD = 200 / 3

export function Scenery({ place, rolling = false }: { place: Place; rolling?: boolean }) {
  const walked = useMotionValue(0)
  const transform = useTransform(walked, (x) => `translateX(${wrap(-PERIOD, 0, x)}%)`)
  const still = useReducedMotion()
  useEffect(() => {
    if (!rolling || still) return
    const from = walked.get()
    // The parade walks to the left, where its first friend stands, so the town moves right.
    const walk = animate(walked, from + SPEED * 60, { duration: 60, ease: 'linear' })
    return () => walk.stop()
  }, [rolling, still, walked])
  const style = { backgroundImage: `url(${pictureUrl(`place-${place}`)})` }
  return (
    <span className={`scenery ${place}`} aria-hidden="true">
      <motion.span className="strip" style={{ transform }}>
        <span style={style} />
        <span className="mirrored" style={style} />
        <span style={style} />
      </motion.span>
    </span>
  )
}
