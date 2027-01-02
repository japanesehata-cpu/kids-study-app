import { motion } from 'framer-motion'
import { IconArt } from './IconArt'

/** A handful of hearts that fly up from her and are gone. */
export function Hearts({ count = 9 }: { count?: number }) {
  return (
    <span className="hearts" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => {
        // A fan over the upper half.
        const angle = Math.PI * ((i + 0.5) / count)
        const far = 1 + (i % 3) * 0.28
        return (
          <motion.span
            key={i} initial={{ x: 0, y: 0, scale: 0.4, opacity: 1 }}
            animate={{ x: `${Math.cos(angle) * 320 * far}%`, y: ['0%', `${-Math.sin(angle) * 380 * far}%`, `${-Math.sin(angle) * 300 * far}%`], scale: [0.4, 1.1, 0.8], opacity: [1, 1, 0] }}
            transition={{ duration: 1.2, delay: (i % 3) * 0.08, ease: 'easeOut' }}
          >
            <IconArt icon="heart" />
          </motion.span>
        )
      })}
    </span>
  )
}
