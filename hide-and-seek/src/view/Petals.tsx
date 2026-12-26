import { motion } from 'framer-motion'
import type { Spot } from './hiding'
import { IconArt } from './IconArt'
import { PictureArt } from './PictureArt'

/** Hearts rise for everybody who is found; flowers dance as well when the first clue was enough. */
export function Petals({ many, spot }: { many: boolean; spot: Spot }) {
  return (
    <span className="petals" style={{ left: `${spot.x}%`, bottom: `${spot.y}%` }} aria-hidden="true">
      {Array.from({ length: 5 }, (_, i) => (
        <motion.span
          key={`h${i}`} style={{ left: `${10 + i * 20}%`, top: '20%' }}
          initial={{ y: 0, scale: 0, opacity: 0 }} animate={{ y: -90 - (i % 2) * 36, scale: [0.3, 1.1, 1], opacity: [0, 1, 0] }}
          transition={{ duration: 1.5, delay: 0.45 + i * 0.13 }}
        >
          <IconArt icon="heart" />
        </motion.span>
      ))}
      {many &&
        Array.from({ length: 16 }, (_, i) => {
          const angle = (i / 16) * Math.PI * 2
          return (
            <motion.span
              key={`f${i}`} className="petal" style={{ left: '50%', top: '45%' }}
              initial={{ x: 0, y: 0, scale: 0, rotate: 0, opacity: 1 }}
              animate={{ x: Math.cos(angle) * (120 + (i % 3) * 34), y: [0, Math.sin(angle) * 150 - 70, Math.sin(angle) * 150 + 60], scale: [0, 1, 0.9], rotate: 200 + i * 20, opacity: [1, 1, 0] }}
              transition={{ duration: 2, delay: 0.4 + (i % 4) * 0.06, ease: 'easeOut' }}
            >
              <PictureArt name="flower" emoji="🌸" />
            </motion.span>
          )
        })}
    </span>
  )
}
