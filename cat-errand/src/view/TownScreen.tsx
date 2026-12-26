import { motion } from 'framer-motion'
import { useEffect, useMemo, useState } from 'react'
import { BigButton } from '../lib/BigButton'
import { HOMES, friendsOn, openStreets, ornamentsOn, type Friend, type News } from '../rules/town'
import { Fireworks } from './Fireworks'
import { FriendArt } from './FriendArt'
import { IconArt } from './IconArt'
import { PictureArt } from './PictureArt'
import { PlayHeader } from './PlayHeader'
import { HOUSE_OF, placeStyle } from './pictures'
import { playArrival } from './sounds'
import { STREET_NAMES, S } from './strings'
import { useJoy } from './useJoy'

const EMOJI = { lamp: '🏮', flowerpot: '🪴', mailbox: '📮', fountain: '⛲' }
const COME_SECONDS = 0.9

interface Props {
  rounds: number
  /** What has just come, right after a round. */
  news: News | null
  onPlay: () => void
  onHome: () => void
}

export function TownScreen({ rounds, news, onPlay, onHome }: Props) {
  const open = openStreets(rounds)
  const [at, setAt] = useState(() => (news ? open.indexOf(news.street) : open.length - 1))
  const street = open[at]
  const here = news?.street === street ? news : null
  useEffect(() => {
    if (news) playArrival()
  }, [news])

  const friends = friendsOn(street, rounds)
  const ornaments = ornamentsOn(street, rounds)
  // The next street has only just come into sight.
  const isNew = news !== null && open.length > openStreets(rounds - 1).length && at === open.length - 2
  const shows = useMemo(() => (here ? (here.friend || here.ornament ? 4 : 9) : 0), [here])
  return (
    <div className="screen town" data-street={street}>
      <span className="place" style={placeStyle('night')} aria-hidden="true" />
      <span className="place mood" aria-hidden="true" />
      {shows > 0 && <Fireworks count={shows} />}
      <PlayHeader onHome={onHome}>
        <span className="street-name">{STREET_NAMES[street]}</span>
      </PlayHeader>
      <div className="street" role="group" aria-label={STREET_NAMES[street]}>
        {HOMES[street].map((friend, i) => (
          <span key={friend} className={`house${i < friends.length ? ' lit' : ''}${here?.friend === friend ? ' lighting' : ''}`} data-spot={i}>
            <PictureArt name={`house-${HOUSE_OF[friend]}`} emoji="🏠" />
          </span>
        ))}
        {ornaments.map((ornament, i) => (
          <motion.span
            key={ornament} className="ornament" data-kind={ornament}
            initial={here?.ornament && i === ornaments.length - 1 ? { scale: 0 } : false} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 14, delay: COME_SECONDS }}
          >
            <PictureArt name={ornament} emoji={EMOJI[ornament]} />
          </motion.span>
        ))}
        {friends.map((friend, i) => (
          <Resident key={friend} friend={friend} spot={i} isNew={here?.friend === friend} glad={here !== null} />
        ))}
      </div>
      <nav className="town-nav">
        <BigButton className={`icon${at === 0 ? ' gone' : ''}`} label={S.previousStreet} onClick={() => setAt(at - 1)}>
          <IconArt icon="arrow" back />
        </BigButton>
        <BigButton className="main" onClick={onPlay}>
          {S.play}
        </BigButton>
        <BigButton className={`icon${at === open.length - 1 ? ' gone' : ''}${isNew ? ' bounce' : ''}`} label={S.nextStreet} onClick={() => setAt(at + 1)}>
          <IconArt icon="arrow" />
        </BigButton>
      </nav>
    </div>
  )
}

function Resident({ friend, spot, isNew, glad }: { friend: Friend; spot: number; isNew: boolean; glad: boolean }) {
  const { controls, leap, rejoice } = useJoy(friend)
  useEffect(() => {
    if (!glad) return
    const timer = setTimeout(leap, (COME_SECONDS + (isNew ? 0.7 : 1 + spot * 0.15)) * 1000)
    return () => clearTimeout(timer)
    // Once, on arrival.
    // eslint-disable-next-line
  }, [])
  return (
    <motion.button
      type="button" className="resident" data-spot={spot} aria-label={S.friend} onClick={rejoice}
      initial={isNew ? { scale: 0 } : false} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 200, damping: 13, delay: COME_SECONDS }}
    >
      <motion.span className="resident-art" animate={controls}>
        <FriendArt friend={friend} />
      </motion.span>
    </motion.button>
  )
}
