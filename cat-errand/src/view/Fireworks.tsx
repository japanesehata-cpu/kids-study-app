import { motion } from 'framer-motion'

const COLORS = ['#ff9dc0', '#ffd76a', '#8fd0f5', '#c9b2ff', '#a9ecb8']
const RAYS = 14

/** In the sky over the town, one after the other. */
export function Fireworks({ count }: { count: number }) {
  return (
    <div className="fireworks" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <span key={i} style={{ left: `${18 + ((i * 37) % 68)}%`, top: `${9 + ((i * 7) % 15)}%`, color: COLORS[i % COLORS.length] }}>
          {Array.from({ length: RAYS }, (_, ray) => {
            const angle = (ray / RAYS) * 2 * Math.PI
            const far = ray % 2 ? 34 : 56
            return (
              <motion.i
                key={ray} initial={{ x: 0, y: 0, opacity: 0, scale: 0.4 }}
                animate={{ x: Math.cos(angle) * far, y: [0, Math.sin(angle) * far, Math.sin(angle) * far + 16], opacity: [0, 1, 1, 0], scale: [0.4, 1, 0.6] }}
                transition={{ duration: 1.5, delay: 0.7 + i * 0.42, ease: 'easeOut' }}
              />
            )
          })}
        </span>
      ))}
    </div>
  )
}
