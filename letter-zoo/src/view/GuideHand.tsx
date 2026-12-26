import { motion } from 'framer-motion'
import { IconArt } from './IconArt'

/** Shows with a moving hand how the letters are joined. It never takes a touch itself. The
 * points are parts (0-100) of the board it lies on. */
export function GuideHand({ points }: { points: { x: number; y: number }[] }) {
  const last = points.length - 1
  const way = [points[0], ...points, points[last]]
  return (
    <motion.span
      className="guide-hand"
      initial={false}
      animate={{
        left: way.map((p) => `${p.x}%`),
        top: way.map((p) => `${p.y}%`),
        scale: [1.2, 0.95, ...points.slice(1).map(() => 0.95), 1.2],
        opacity: [0, 1, ...points.slice(1).map(() => 1), 0],
      }}
      transition={{ duration: 1 + points.length * 0.5, repeat: Infinity, repeatDelay: 0.5, ease: 'easeInOut' }}
    >
      <IconArt icon="hand" />
    </motion.span>
  )
}
