import { motion } from 'framer-motion'
import { useState } from 'react'
import { BigButton } from '../lib/BigButton'
import { usePress } from '../lib/usePress'
import { ANIMALS, SPECIALS, isSpecial, type Friend } from '../rules/friends'
import { PrincessArt } from './art'
import { FriendArt } from './FriendArt'
import { IconArt } from './IconArt'
import { forestStyle } from './pictures'
import { SeekHeader } from './SeekHeader'
import { playRustle } from './sounds'
import { S } from './strings'
import { Visitor } from './Visitor'
import { say } from './voice'

const PAGES: readonly (readonly Friend[])[] = [ANIMALS, SPECIALS]

/** Everybody met so far. `fresh` have just been found and are glad to be here. */
export function PlazaScreen({ met, fresh, onHome, onPlay }: { met: Friend[]; fresh: Friend[]; onHome: () => void; onPlay: () => void }) {
  const [page, setPage] = useState(() => (fresh.length > 0 && isSpecial(fresh[fresh.length - 1]) ? 1 : 0))
  return (
    <div className="screen seek plaza" style={forestStyle}>
      <SeekHeader onHome={onHome} />
      <motion.div key={page} className="meadow" initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }}>
        {PAGES[page].map((friend) => (
          <span key={friend} className="seat">
            {met.includes(friend) ? (
              <Visitor friend={friend} onTouch={() => say(friend)} cheerAfter={fresh.includes(friend) ? 500 + fresh.indexOf(friend) * 350 : undefined} />
            ) : (
              <Stranger friend={friend} />
            )}
          </span>
        ))}
      </motion.div>
      <div className="plaza-buttons">
        <BigButton className={`icon${page === 0 ? ' gone' : ''}`} label={S.previousPage} onClick={() => setPage(0)}>
          <IconArt icon="arrow" back />
        </BigButton>
        <BigButton className="plaza-play" label={S.play} onClick={onPlay}>
          <PrincessArt mood="count" />
        </BigButton>
        <BigButton className={`icon${page === 1 ? ' gone' : ''}`} label={S.nextPage} onClick={() => setPage(1)}>
          <IconArt icon="arrow" />
        </BigButton>
      </div>
    </div>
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
