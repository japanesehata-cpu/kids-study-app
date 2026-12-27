import { motion } from 'framer-motion'
import { useState } from 'react'
import { usePress } from '../lib/usePress'
import { SONGS_MAX, loadSave, type Song } from '../state/save'
import { FriendArt } from './FriendArt'
import { ParadeHeader } from './ParadeHeader'
import { PictureArt } from './PictureArt'
import { Scenery } from './Scenery'
import { S } from './strings'
import { usePerformance, type Moment } from './usePerformance'

/** The parades of one's own, to be heard again. */
export function ShelfScreen({ onHome }: { onHome: () => void }) {
  const [songs] = useState(() => loadSave().songs)
  const { moment, playing, play } = usePerformance()
  const [open, setOpen] = useState(-1)
  return (
    <div className="screen parade">
      <Scenery place="castle" />
      <ParadeHeader onHome={onHome} />
      <div className="shelf">
        {Array.from({ length: SONGS_MAX }, (_, i) =>
          songs[i] ? (
            <MusicBox
              key={i} song={songs[i]} label={S.song(i + 1)} moment={playing && open === i ? moment : null}
              onPress={() => {
                setOpen(i)
                play(songs[i], { ending: true })
              }}
            />
          ) : (
            <span key={i} className="music-box empty">
              <span className="box">
                <PictureArt name="music-box" emoji="🎁" />
              </span>
            </span>
          ),
        )}
      </div>
    </div>
  )
}

function MusicBox({ song, label, moment, onPress }: { song: Song; label: string; moment: Moment | null; onPress: () => void }) {
  const press = usePress(onPress)
  return (
    <button type="button" className={`plain-button music-box${moment ? ' open' : ''}`} aria-label={label} {...press}>
      <span className="dancers">
        {song.map(({ friend }, i) => {
          const hops = moment?.place === i || moment?.place === 'all'
          return (
            <motion.span key={i} animate={{ y: hops ? ['0%', '-28%', '0%'] : '0%' }} transition={{ duration: 0.45 }}>
              <FriendArt friend={friend} />
            </motion.span>
          )
        })}
      </span>
      <span className="box">
        <PictureArt name="music-box" emoji="🎁" />
      </span>
    </button>
  )
}
