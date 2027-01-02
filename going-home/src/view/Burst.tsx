import { motion } from 'framer-motion'
import { PictureArt } from './PictureArt'

export interface BurstAt {
  id: number
  picture: 'drop' | 'icon-sparkle' | 'icon-heart'
  /** In the units of the world. */
  x: number
  y: number
}

const EMOJI = { drop: '💧', 'icon-sparkle': '✨', 'icon-heart': '💗' }

/** A handful of little pictures that fly apart and are gone. */
export function Burst({ picture, x, y, count = 7 }: Omit<BurstAt, 'id'> & { count?: number }) {
  return (
    <span className="burst" style={{ left: `calc(var(--u) * ${x})`, bottom: `calc(var(--u) * ${y})` }}>
      {Array.from({ length: count }, (_, i) => {
        // A fan over the upper half.
        const angle = Math.PI * ((i + 0.5) / count)
        const far = 1 + (i % 3) * 0.28
        return (
          <motion.span
            key={i} initial={{ x: 0, y: 0, scale: 0.4, opacity: 1 }}
            animate={{ x: `${Math.cos(angle) * 260 * far}%`, y: [`0%`, `${-Math.sin(angle) * 300 * far}%`, `${-Math.sin(angle) * 200 * far}%`], scale: [0.4, 1, 0.8], opacity: [1, 1, 0] }}
            transition={{ duration: 0.9, ease: 'easeOut' }}
          >
            <PictureArt name={picture} emoji={EMOJI[picture]} />
          </motion.span>
        )
      })}
    </span>
  )
}
