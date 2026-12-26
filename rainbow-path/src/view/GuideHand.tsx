import { motion } from 'framer-motion'
import type { Size } from '../rules/road'
import { IconArt } from './IconArt'
import { stagePlace, type Spot } from './geometry'

/** Taps one place, or strokes from one to the next. It never takes a touch itself. */
export function GuideHand({ size, spots }: { size: Size; spots: Spot[] }) {
  const places = spots.map((spot) => stagePlace(size, spot))
  const way = [places[0], ...places, places[places.length - 1]]
  const down = places.map(() => 0.9)
  return (
    <motion.span
      key={JSON.stringify(spots)}
      className="guide-hand"
      initial={false}
      animate={{
        left: way.map((p) => p.left),
        top: way.map((p) => p.top),
        scale: [1.2, ...down, 1.2],
        opacity: [0, ...places.map(() => 1), 0],
      }}
      transition={{ duration: 0.9 + places.length * 0.4, repeat: Infinity, repeatDelay: 0.4, ease: 'easeInOut' }}
    >
      <IconArt icon="hand" />
    </motion.span>
  )
}
