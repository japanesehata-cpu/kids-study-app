import { motion, useIsPresent, useReducedMotion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import type { Tool } from '../rules/tools'
import { Burst } from './Burst'
import { MEADOW } from './motion/layout'
import { Track, stateAt } from './motion/track'
import { PictureArt } from './PictureArt'
import { TOOL_EMOJI } from './pictures'
import { play, playGift, playHome } from './sounds'
import { useQuiet } from './useQuiet'
import { useScript } from './useScript'
import { CatArt, Mover, World } from './World'

const STAY_MS = 6000
/** Where mother waits. */
const DOOR = 138
const GIFT_AFTER_MS = 1300

/** `gift`: the tool she gets this time. */
export function HomeScene({ gift, onNext }: { gift: Tool | null; onNext: () => void }) {
  const [way] = useState(() => new Track({ x: -130, pose: 'walk' }).to(1.7, { x: DOOR - 74, pose: 'walk', ease: 'out' }).to(0.4, { x: DOOR - 26, hops: 1, lift: 34, ease: 'even', pose: 'joy' }))
  const [start] = useState(() => stateAt(way, 0))
  const [home, setHome] = useState(false)
  const [given, setGiven] = useState(false)
  const cat = useRef<HTMLSpanElement>(null)
  const none = useRef(null)
  const [, setScript] = useScript(cat, none, none, ({ sound }) => play(sound))
  const present = useIsPresent()
  const calm = useReducedMotion()
  useQuiet(present && home ? STAY_MS : null, onNext)

  useEffect(() => {
    setScript({
      cat: way, seconds: way.end, cues: [{ at: 0.05, sound: 'steps' }, { at: 0.95, sound: 'steps' }, { at: 1.7, sound: 'hop' }],
      then: () => {
        setScript(null)
        setHome(true)
        playHome()
      },
    })
  }, [way, setScript])

  useEffect(() => {
    if (!home || !gift) return
    const timer = setTimeout(() => {
      setGiven(true)
      playGift()
    }, GIFT_AFTER_MS)
    return () => clearTimeout(timer)
  }, [home, gift])

  return (
    <motion.div
      className={`round at-home${home ? ' together' : ''}`} initial={calm ? false : { x: '100%' }} animate={{ x: 0 }} exit={calm ? { opacity: 0 } : { x: '-100%' }}
      transition={{ duration: 0.7, ease: 'easeInOut' }}
    >
      <div className="stage">
        <World layout={MEADOW}>
          <span className="house">
            <span className="shine" />
            <PictureArt name="house" emoji="🏡" />
          </span>
          <span className="mama" style={{ left: `calc(var(--u) * ${DOOR})` }}>
            <PictureArt name="mama-wave" emoji="🐈" className={home ? 'gone' : ''} />
            <motion.span className="hug" animate={home ? { scale: [0.94, 1.05, 1] } : undefined} transition={{ duration: 0.5 }}>
              <PictureArt name="mama-hug" emoji="💞" className={home ? '' : 'gone'} />
            </motion.span>
          </span>
          {!home && (
            <Mover className="cat" state={start} element={cat}>
              <CatArt />
            </Mover>
          )}
          {home && <Burst picture="icon-heart" x={DOOR} y={130} count={9} />}
        </World>
        {given && gift && (
          <motion.span className="gift" initial={{ scale: 0, y: '60%' }} animate={{ scale: [0, 1.15, 1], y: ['60%', '-10%', '0%'] }} transition={{ duration: 0.7 }}>
            <motion.span animate={{ rotate: [-4, 4, -4] }} transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}>
              <PictureArt name={`tool-${gift}`} emoji={TOOL_EMOJI[gift]} />
            </motion.span>
          </motion.span>
        )}
      </div>
    </motion.div>
  )
}
