import { motion } from 'framer-motion'

const CONFETTI = ['#ff9dc0', '#8fd0f5', '#ffd76a', '#b9a0ee', '#a9dfb4']

/** Begins to fall after `delay` seconds. */
export function Confetti({ delay }: { delay: number }) {
  return (
    <div className="confetti" aria-hidden="true">
      {Array.from({ length: 28 }, (_, i) => (
        <motion.span
          key={i}
          style={{ left: `${(i * 41) % 100}%`, background: CONFETTI[i % CONFETTI.length], borderRadius: i % 3 ? 3 : '50%' }}
          initial={{ y: '-10vh', rotate: 0, opacity: 0 }}
          animate={{ y: '105vh', rotate: 360 + i * 30, opacity: [0, 1, 1, 0.8] }}
          transition={{ duration: 2.4 + (i % 5) * 0.3, delay: delay + (i % 7) * 0.12, ease: 'linear' }}
        />
      ))}
    </div>
  )
}
