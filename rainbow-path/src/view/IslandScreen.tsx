import { motion } from 'framer-motion'
import { useEffect, useState, type ReactNode } from 'react'
import { BigButton } from '../lib/BigButton'
import { colourOf, friendsOn, openIslands, ornamentsOn, type Friend, type Gift, type Island } from '../rules/islands'
import type { Arrival } from '../state/session'
import { Confetti } from './Confetti'
import { FriendArt } from './FriendArt'
import { IconArt } from './IconArt'
import { PictureArt } from './PictureArt'
import { PlayHeader } from './PlayHeader'
import { islandStyle } from './pictures'
import { ScoreBoard } from './ScoreBoard'
import { playArrival } from './sounds'
import { FRIEND_NAMES, ISLAND_NAMES, ORNAMENT_NAMES, S } from './strings'
import { useJoy } from './useJoy'

const EMOJI = { tulips: '🌷', balloons: '🎈', lamp: '🌟', pinwheel: '🎏' }
const COME_SECONDS = 0.7

interface Props {
  rounds: number
  /** What has just come, right after a round. */
  gift: Gift | null
  /** What it was worth. */
  arrival: Arrival | null
  onPlay: () => void
  onHome: () => void
}

/** After a round the points are counted first, in front of the island as it was before. */
export function IslandScreen({ rounds, gift, arrival, onPlay, onHome }: Props) {
  const [counting, setCounting] = useState(arrival !== null)
  if (!counting || !arrival) return <Islands key="after" rounds={rounds} gift={gift} onPlay={onPlay} onHome={onHome} />
  return (
    <Islands key="before" rounds={rounds - 1} start={gift?.island} gift={null} onPlay={onPlay} onHome={onHome}>
      <ScoreBoard arrival={arrival} onDone={() => setCounting(false)} />
    </Islands>
  )
}

type IslandsProps = Omit<Props, 'arrival'> & { start?: Island; children?: ReactNode }

function Islands({ rounds, gift, start, onPlay, onHome, children }: IslandsProps) {
  const open = openIslands(rounds)
  const [at, setAt] = useState(() => Math.max(0, gift || start ? open.indexOf((gift?.island ?? start)!) : open.length - 1))
  const island = open[at]
  const news = gift?.island === island ? gift : null
  useEffect(() => {
    if (gift) playArrival()
  }, [gift])

  const gray = 1 - colourOf(island, rounds)
  const friends = friendsOn(island, rounds)
  const ornaments = ornamentsOn(island, rounds)
  // The next island has only just come into sight.
  const isNew = gift !== null && open.length > openIslands(rounds - 1).length && at === open.length - 2
  return (
    <div className="screen island">
      <span className="place" style={islandStyle(island)} aria-hidden="true" />
      <motion.span
        key={island} className="place gray" style={islandStyle(island)} aria-hidden="true"
        initial={{ opacity: news?.friend ? 1 - colourOf(island, rounds - 1) : gray }} animate={{ opacity: gray }} transition={{ duration: 1.8, delay: 0.3 }}
      />
      {news && <Confetti delay={0.6} />}
      <PlayHeader onHome={onHome} />
      {news && (news.friend || news.ornament) && (
        <motion.p className="island-news" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 240, damping: 14, delay: COME_SECONDS + 0.5 }}>
          {news.friend ? S.came(FRIEND_NAMES[news.friend]) : S.grew(ORNAMENT_NAMES[news.ornament!])}
          {isNew && <span>{S.opened}</span>}
        </motion.p>
      )}
      <div className="ground" role="group" aria-label={ISLAND_NAMES[island]}>
        {ornaments.map((ornament, i) => (
          <motion.span
            key={`${island}-${i}`} className="ornament" data-spot={i}
            initial={news?.ornament && i === ornaments.length - 1 ? { scale: 0 } : false} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 14, delay: COME_SECONDS }}
          >
            <PictureArt name={ornament} emoji={EMOJI[ornament]} />
          </motion.span>
        ))}
        {friends.map((friend, i) => (
          <Resident key={friend} friend={friend} spot={i} isNew={news?.friend === friend} glad={news !== null} />
        ))}
      </div>
      <nav className="island-nav">
        <BigButton className={`icon${at === 0 ? ' gone' : ''}`} label={S.previousIsland} onClick={() => setAt(at - 1)}>
          <IconArt icon="arrow" back />
        </BigButton>
        <BigButton className="main" onClick={onPlay} label={S.play}>
          <IconArt icon="arrow" />
        </BigButton>
        <BigButton className={`icon${at === open.length - 1 ? ' gone' : ''}${isNew ? ' bounce' : ''}`} label={S.nextIsland} onClick={() => setAt(at + 1)}>
          <IconArt icon="arrow" />
        </BigButton>
      </nav>
      {children}
    </div>
  )
}

function Resident({ friend, spot, isNew, glad }: { friend: Friend; spot: number; isNew: boolean; glad: boolean }) {
  const { controls, leap, rejoice } = useJoy(friend)
  useEffect(() => {
    if (!glad) return
    const timer = setTimeout(leap, (COME_SECONDS + (isNew ? 0.6 : 0.9 + spot * 0.15)) * 1000)
    return () => clearTimeout(timer)
    // Once, on arrival.
    // eslint-disable-next-line
  }, [])
  return (
    <motion.button
      type="button" className="resident" data-spot={spot} aria-label={S.friend} onClick={rejoice}
      initial={isNew ? { scale: 0, y: -160 } : false} animate={{ scale: 1, y: 0 }} transition={{ type: 'spring', stiffness: 160, damping: 13, delay: COME_SECONDS }}
    >
      <motion.span className="resident-art" animate={controls}>
        <FriendArt friend={friend} />
      </motion.span>
    </motion.button>
  )
}
