import { motion } from 'framer-motion'
import { IconArt } from './IconArt'

/** Hearts that fly away from around her head and are gone. They never cover her face. */
export function Hearts({ count = 9 }: { count?: number }) {
  return (
    <span className="hearts" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => {
        // A fan over the upper half.
        const angle = Math.PI * ((i + 0.5) / count)
        const far = 1 + (i % 3) * 0.2
        const at = (share: number) => ({ x: `${Math.cos(angle) * 125 * share}%`, y: `${-Math.sin(angle) * 125 * share}%` })
        const [from, to] = [at(0.72), at(far)]
        return (
          <motion.span
            key={i} initial={{ ...from, scale: 0.4, opacity: 1 }}
            animate={{ x: to.x, y: to.y, scale: [0.4, 1.1, 0.8], opacity: [1, 1, 0] }}
            transition={{ duration: 1.2, delay: (i % 3) * 0.08, ease: 'easeOut' }}
          >
            <IconArt icon="heart" />
          </motion.span>
        )
      })}
    </span>
  )
}
