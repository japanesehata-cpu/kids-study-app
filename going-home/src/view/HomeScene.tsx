import { motion, useIsPresent, useReducedMotion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { friendsAfter, giftOf, visitorOf } from '../rules/gifts'
import { Burst } from './Burst'
import { Friends, Hopping } from './Friends'
import { IconArt } from './IconArt'
import { MEADOW } from './motion/layout'
import { Track, stateAt } from './motion/track'
import { PictureArt } from './PictureArt'
import { TOOL_EMOJI } from './pictures'
import { play, playGift, playHome, playVisitor } from './sounds'
import { useQuiet } from './useQuiet'
import { useScript } from './useScript'
import { CatArt, Mover, World } from './World'

const STAY_MS = 8000
/** Where mother waits. */
const DOOR = 138
const GIFT_AFTER_MS = 1300
/** The visitor waits until the gift has been seen. */
const VISITOR_AFTER_MS = [1500, 3300]
const WALK_MS = 1300
/** Where the visitor stops, beside the cat. */
const GUEST = 42

/** `trips`: how often she has come home, with this time. The gift and the visitor follow from it. */
export function HomeScene({ trips, onNext }: { trips: number; onNext: () => void }) {
  const gift = giftOf(trips)
  const visitor = visitorOf(trips)
  const friends = friendsAfter(trips - 1).filter((friend) => friend !== visitor)
  const [way] = useState(() => new Track({ x: -130, pose: 'walk' }).to(1.7, { x: DOOR - 74, pose: 'walk', ease: 'out' }).to(0.4, { x: DOOR - 26, hops: 1, lift: 34, ease: 'even', pose: 'joy' }))
  const [start] = useState(() => stateAt(way, 0))
  const [home, setHome] = useState(false)
  const [given, setGiven] = useState(false)
  const [visit, setVisit] = useState<'none' | 'coming' | 'here'>('none')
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

  useEffect(() => {
    if (!home) return
    const after = VISITOR_AFTER_MS[gift ? 1 : 0]
    const timers = [
      setTimeout(() => {
        setVisit('coming')
        playVisitor(WALK_MS)
      }, after),
      setTimeout(() => setVisit('here'), after + WALK_MS),
    ]
    return () => timers.forEach(clearTimeout)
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
          <Friends friends={friends} joy={visit === 'here' ? 1 : 0} />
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
          {visit !== 'none' && (
            <motion.span
              className="friend visitor" style={{ left: `calc(var(--u) * ${GUEST})` }} initial={{ x: calm ? 0 : '-190%' }}
              animate={{ x: 0, y: calm ? 0 : [0, '-15%', 0, '-15%', 0, '-15%', 0, '-15%', 0, '-15%', 0] }} transition={{ duration: WALK_MS / 1000, ease: 'linear' }}
            >
              <Hopping friend={visitor} joy={visit === 'here' ? 1 : 0} />
            </motion.span>
          )}
          {visit === 'here' && <Burst picture="icon-heart" x={GUEST} y={104} count={7} />}
        </World>
        {given && gift && (
          <motion.span className="gift" initial={{ scale: 0.1, x: '70%', y: '190%' }} animate={{ scale: [0.1, 0.7, 1.15, 1], x: ['70%', '50%', '8%', '0%'], y: ['190%', '40%', '-14%', '0%'] }} transition={{ duration: 0.95, ease: 'easeOut' }}>
            <span className="rays" />
            {[8, 78, 90].map((left, i) => (
              <span key={left} className="twinkle" style={{ left: `${left}%`, top: `${[14, 4, 66][i]}%`, animationDelay: `${i * 0.5}s` }}>
                <IconArt icon="sparkle" />
              </span>
            ))}
            <motion.span animate={{ rotate: [-4, 4, -4] }} transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}>
              <PictureArt name={`tool-${gift}`} emoji={TOOL_EMOJI[gift]} />
            </motion.span>
          </motion.span>
        )}
      </div>
    </motion.div>
  )
}
