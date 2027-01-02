import { motion, type TargetAndTransition } from 'framer-motion'
import type { GuestId } from '../rules/guests'
import { CocoArt, type CocoPose } from './CocoArt'
import { GuestArt } from './GuestArt'
import { GUEST_LOOKS } from './guests'
import { GuideFairyArt } from './PieceArt'
import { DANCE_BEAT } from './sounds'

/* What the end of a field adds to its score: who dances, and what comes down behind it. */

/** Four beats, over and over: every dance starts and ends its round together. */
const ROUND = { duration: DANCE_BEAT * 4, repeat: Infinity }

const GUEST_DANCES: Record<GuestId, TargetAndTransition> = {
  smallPrincess: { rotate: [0, 13, 0, -13, 0], skewX: [0, -5, 0, 5, 0], x: [0, 7, 0, -7, 0] },
  rainbowQueen: { y: [0, -16, 0, -16, 0], rotate: [0, 4, 0, -4, 0] },
  mermaid: { y: [0, -9, 0, 9, 0], rotate: [-6, 0, 6, 0, -6] },
  ballerina: { y: [0, -10, 0, -10, 0], rotateY: [0, 180, 360, 540, 720] },
}

/** With her own notes (sounds.ts). */
const ENTER_DELAY = 0.25

/** ルル and ココ, watching the points being counted and then happy together; for the golden
 * dance a guest comes in between them. */
export function Dancers({ guest, still, pose }: { guest: GuestId | null; still: boolean; pose: CocoPose }) {
  const dance = (side: 1 | -1) => {
    if (pose === 'stand') return { animate: { rotate: [-2 * side, 2 * side, -2 * side] }, transition: { duration: 2.4, repeat: Infinity } }
    if (!guest) return { animate: { rotate: [-6 * side, 6 * side, -6 * side], y: [0, -8, 0] }, transition: { duration: 1.1, repeat: Infinity } }
    const turnAround = still ? {} : { rotateY: [0, 0, 0, 0, 360] }
    return {
      animate: { y: [0, -16, 0, -16, 0], rotate: [0, 9 * side, 0, -9 * side, 0], x: [0, 6 * side, 0, 6 * side, 0], ...turnAround },
      transition: { ...ROUND, delay: side === 1 ? 0 : DANCE_BEAT / 2 },
    }
  }
  return (
    <div className={`dancers${guest ? ' three' : ''}`}>
      <motion.div className="dancer" {...dance(1)}>
        <GuideFairyArt />
      </motion.div>
      {guest && <Guest guest={guest} still={still} />}
      <motion.div className="dancer coco-dancer" {...dance(-1)}>
        <CocoArt pose={pose} />
      </motion.div>
    </div>
  )
}

function Guest({ guest, still }: { guest: GuestId; still: boolean }) {
  const { rotateY, ...calm } = GUEST_DANCES[guest]
  return (
    <motion.div className="guest-dancer" initial={still ? false : { x: '70vw', opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: ENTER_DELAY, duration: 0.55, ease: 'easeOut' }}>
      {guest === 'rainbowQueen' && <Rainbow still={still} />}
      <motion.div animate={still || !rotateY ? calm : { ...calm, rotateY }} transition={{ ...ROUND, ease: 'easeInOut' }}>
        <GuestArt guest={guest} />
      </motion.div>
    </motion.div>
  )
}

const RAINBOW = ['#ff8fb8', '#ffc94d', '#9be08f', '#7cc8f5', '#b394f0']

/** Opens behind the queen each time she hops. */
function Rainbow({ still }: { still: boolean }) {
  return (
    <motion.svg className="rainbow" viewBox="0 0 120 64" aria-hidden="true" animate={still ? undefined : { scale: [0.7, 1.12, 0.7, 1.12, 0.7], opacity: [0.35, 1, 0.35, 1, 0.35] }} transition={ROUND}>
      {RAINBOW.map((color, i) => (
        <path key={color} d={`M${5 + i * 7} 64a${55 - i * 7} ${55 - i * 7} 0 0 1 ${110 - i * 14} 0`} stroke={color} strokeWidth={7} fill="none" />
      ))}
    </motion.svg>
  )
}

/** Petals falling over the whole screen, behind everything else. For the golden dance they are
 * golden, and half of what falls is the guest's own. */
export function PetalRain({ guest }: { guest: GuestId | null }) {
  return (
    <div className={`rain${guest ? ' golden' : ''}`} aria-hidden="true">
      {Array.from({ length: 26 }, (_, i) => (
        <motion.span
          key={i}
          className={guest && i % 2 ? `${GUEST_LOOKS[guest].falls} k${i % 5}` : `petal c${i % 4}`}
          style={{ left: `${(i * 37) % 100}%` }}
          initial={{ y: '-10dvh', rotate: i * 40, opacity: 1 }}
          animate={{ y: '108dvh', x: [0, i % 2 ? 26 : -26, 0], rotate: i * 40 + 360 }}
          transition={{ duration: 3 + (i % 5) * 0.5, delay: (i % 9) * 0.35, repeat: 2, ease: 'linear' }}
        />
      ))}
    </div>
  )
}
