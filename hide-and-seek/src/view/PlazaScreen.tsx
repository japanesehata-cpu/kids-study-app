import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { BigButton } from '../lib/BigButton'
import { usePress } from '../lib/usePress'
import { ANIMALS, SPECIALS, isSpecial, type Friend } from '../rules/friends'
import { PrincessArt } from './art'
import { Drift } from './Drift'
import { FriendArt } from './FriendArt'
import { IconArt } from './IconArt'
import { forestStyle } from './pictures'
import { SeekHeader } from './SeekHeader'
import { playMoveIn, playRustle } from './sounds'
import { S } from './strings'
import { Visitor } from './Visitor'
import { say } from './voice'

const PAGES: readonly (readonly Friend[])[] = [ANIMALS, SPECIALS]

const PAUSE_MS = 550
const WALK_MS = 900

interface Props {
  met: Friend[]
  /** Have just been found and are glad to be here. */
  fresh: Friend[]
  /** Those of them who come for the very first time, one after the other. */
  moving: Friend[]
  onHome: () => void
  onPlay: () => void
}

/** Everybody met so far. */
export function PlazaScreen({ met, fresh, moving, onHome, onPlay }: Props) {
  const [page, setPage] = useState(() => (fresh.length > 0 && isSpecial(fresh[fresh.length - 1]) ? 1 : 0))
  const [arrived, setArrived] = useState<Friend[]>([])
  const [walking, setWalking] = useState<Friend | null>(null)
  const next = moving.find((friend) => PAGES[page].includes(friend) && !arrived.includes(friend)) ?? null

  useEffect(() => {
    if (!next) return
    const timers = [
      setTimeout(() => {
        setWalking(next)
        playMoveIn(WALK_MS)
      }, PAUSE_MS),
      setTimeout(() => {
        setArrived((all) => [...all, next])
        say(next)
      }, PAUSE_MS + WALK_MS),
    ]
    return () => timers.forEach(clearTimeout)
  }, [next])

  const turnTo = (to: number) => {
    setWalking(null)
    setPage(to)
  }
  const isHere = (friend: Friend) => met.includes(friend) && (!moving.includes(friend) || arrived.includes(friend) || walking === friend)
  return (
    <div className="screen seek plaza" style={forestStyle}>
      <Drift />
      <SeekHeader onHome={onHome} />
      <motion.div key={page} className="meadow" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        {PAGES[page].map((friend, i) => (
          <span key={friend} className="seat" data-walking={walking === friend}>
            {!isHere(friend) ? (
              <Stranger friend={friend} />
            ) : moving.includes(friend) ? (
              <MovingIn friend={friend} from={i % 3 === 0 ? -1 : 1} far={i % 3 === 1 ? 2.3 : 1.4} walks={walking === friend} />
            ) : (
              <Visitor friend={friend} onTouch={() => say(friend)} cheerAfter={fresh.includes(friend) ? 500 + fresh.indexOf(friend) * 350 : undefined} />
            )}
          </span>
        ))}
      </motion.div>
      <div className="plaza-buttons">
        <BigButton className={`icon${page === 0 ? ' gone' : ''}`} label={S.previousPage} onClick={() => turnTo(0)}>
          <IconArt icon="arrow" back />
        </BigButton>
        <BigButton className="plaza-play" label={S.play} onClick={onPlay}>
          <PrincessArt mood="count" />
        </BigButton>
        <BigButton className={`icon${page === 1 ? ' gone' : ''}`} label={S.nextPage} onClick={() => turnTo(1)}>
          <IconArt icon="arrow" />
        </BigButton>
      </div>
    </div>
  )
}

/** Comes hopping over the grass from beside the screen, and is glad to have arrived. */
function MovingIn({ friend, from, far, walks }: { friend: Friend; from: 1 | -1; far: number; walks: boolean }) {
  // Whoever has arrived before the page was turned simply stands there.
  const [came] = useState(walks)
  return (
    <>
      <motion.span
        className="moving-in"
        initial={came ? { x: `${from * far * 100}%` } : false}
        animate={{ x: 0, y: came ? [0, '-16%', 0, '-16%', 0, '-16%', 0, '-10%', 0] : 0 }}
        transition={{ duration: WALK_MS / 1000, ease: 'linear' }}
      >
        <Visitor friend={friend} onTouch={() => say(friend)} cheerAfter={came ? WALK_MS + 60 : undefined} />
      </motion.span>
      {came && (
        <span className="welcome" aria-hidden="true">
          {[14, 42, 70].map((left, i) => (
            <motion.span
              key={left} style={{ left: `${left}%` }}
              initial={{ y: 0, scale: 0, opacity: 0 }} animate={{ y: -34 - (i % 2) * 18, scale: [0.3, 1.1, 1], opacity: [0, 1, 0] }}
              transition={{ duration: 1.3, delay: WALK_MS / 1000 + i * 0.14 }}
            >
              <IconArt icon="heart" />
            </motion.span>
          ))}
        </span>
      )}
    </>
  )
}

/** Not met yet: a shadow that keeps its name to itself. */
function Stranger({ friend }: { friend: Friend }) {
  const [touches, setTouches] = useState(0)
  const press = usePress(() => {
    setTouches((n) => n + 1)
    playRustle()
  })
  return (
    <button type="button" className="plain-button visitor stranger" aria-label={S.stranger} {...press}>
      <motion.span key={touches} className="visitor-body" animate={touches > 0 ? { rotate: [0, -5, 5, -3, 0] } : {}} transition={{ duration: 0.5 }}>
        <FriendArt friend={friend} shadow />
      </motion.span>
    </button>
  )
}
