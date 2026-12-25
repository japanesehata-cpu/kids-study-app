import { motion } from 'framer-motion'
import type { ReactNode } from 'react'
import type { Counts } from '../rules/treats'
import { IconArt } from './IconArt'
import { PictureArt } from './PictureArt'

/** Everything has been eaten by now. */
const STARTS = 1

const RAINBOW = ['#ff9dbb', '#ffc58a', '#ffe58a', '#a9dfb4', '#9fd3f5']
const OUTLINE = '#8a5a48'

/** What the treats do to a guest: the kind of treat decides what happens, and their number
 * how much of it (docs/functional-design.md 3.4). Without `effects`, just the guest. */
export function Transformation({ effects, exact, children }: { effects: Counts | null; exact: boolean; children: ReactNode }) {
  const { strawberry = 0, lemon = 0, cookie = 0, jelly = 0, ice = 0 } = effects ?? {}
  // Lying on its side, the phone has little room above a guest.
  const lift = jelly * (window.innerHeight < 500 ? 3 : 8)
  const spring = { type: 'spring', stiffness: 120, damping: 11, delay: STARTS } as const
  return (
    <motion.span
      className="transformation"
      animate={jelly ? { y: [`${-lift}%`, `${-lift - 5}%`, `${-lift}%`] } : { y: 0 }}
      transition={jelly ? { duration: 2.6, repeat: Infinity, ease: 'easeInOut', delay: STARTS } : { duration: 0.2 }}
    >
      {ice > 0 && (
        <motion.svg className="effect-rainbow" viewBox="0 0 300 170" aria-hidden="true" initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={spring}>
          {RAINBOW.slice(0, ice).map((color, i) => {
            const r = 138 - i * 15
            const arc = `M${150 - r} 165A${r} ${r} 0 0 1 ${150 + r} 165`
            return (
              <g key={color} fill="none" strokeLinecap="round">
                <path d={arc} stroke={OUTLINE} strokeWidth={19} />
                <path d={arc} stroke={color} strokeWidth={15} />
              </g>
            )
          })}
        </motion.svg>
      )}
      <motion.span
        className="effect-body"
        animate={
          lemon
            ? { scaleX: [1, 1 - lemon * 0.05, 1 + lemon * 0.02, 1], scaleY: [1, 1 - lemon * 0.03, 1 + lemon * 0.03, 1], x: [0, -lemon * 1.6, lemon * 1.6, -lemon * 1.6, lemon * 1.6, 0] }
            : effects
              ? { scale: exact ? [1, 1.25, 1.12] : [1, 1.1, 1] }
              : { scale: 1 }
        }
        transition={lemon ? { duration: 0.55, repeat: Infinity, repeatDelay: 0.5, delay: STARTS } : { duration: 0.6, delay: effects ? STARTS : 0 }}
      >
        {children}
      </motion.span>
      {jelly > 0 && (
        <motion.span className="effect-bubble" initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={spring}>
          <PictureArt name="bubble" emoji="🫧" className="small" />
        </motion.span>
      )}
      {cookie > 0 && (
        <motion.span className="effect-orbit" initial={{ scale: 0, rotate: 0 }} animate={{ scale: 1, rotate: 360 }} transition={{ scale: spring, rotate: { duration: 7, repeat: Infinity, ease: 'linear', delay: STARTS } }}>
          {Array.from({ length: cookie }, (_, i) => (
            <span key={i} style={{ transform: `rotate(${(i * 360) / cookie}deg)` }}>
              <PictureArt name="star" emoji="⭐" />
            </span>
          ))}
        </motion.span>
      )}
      {Array.from({ length: strawberry * 2 }, (_, i) => (
        <motion.span
          key={i}
          className="effect-heart"
          style={{ left: `${6 + ((i * 37) % 88)}%` }}
          initial={{ y: 0, scale: 0, opacity: 0 }}
          animate={{ y: [0, -150 - (i % 3) * 30], scale: [0.3, 1.1, 1], opacity: [0, 1, 0] }}
          transition={{ duration: 1.9, delay: STARTS + i * 0.16, repeat: Infinity, repeatDelay: 0.5 }}
        >
          <IconArt icon="heart" />
        </motion.span>
      ))}
    </motion.span>
  )
}
