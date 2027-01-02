import { motion } from 'framer-motion'
import { BigButton } from '../../shared/BigButton'
import { setSoundOn, useSoundOn } from '../../shared/settings'
import { FlowerArt } from './FlowerArt'
import { GardenIcon } from './GardenIcon'
import { IconArt } from './IconArt'
import { Picture } from './Picture'
import { S } from './strings'

interface Props {
  target: number
  bloomed: number
  golden?: boolean[]
  goal: number
  onHome: () => void
  onFields: () => void
}

/** The same note as in the other games, where a bell is something to ring. */
function SoundArt({ on }: { on: boolean }) {
  return (
    <svg className="sound-art" viewBox="0 0 100 100" aria-hidden="true">
      <Picture name={on ? 'note' : 'note__off'} width={100} height={100}>
        <text x={50} y={78} fontSize={76} textAnchor="middle">
          {on ? '🎵' : '🔇'}
        </text>
      </Picture>
    </svg>
  )
}

export function PlayHeader({ target, bloomed, golden = [], goal, onHome, onFields }: Props) {
  const sound = useSoundOn()
  return (
    <header className="play-header">
      <div className="play-buttons">
        <BigButton className="icon" label={S.home} onClick={onHome}>
          <IconArt icon="home" />
        </BigButton>
        <div className="target" aria-label={`${S.target} ${target}`}>
          <span className="target-flower">
            <FlowerArt petals={target} />
          </span>
          <span className="target-text">
            <small>{S.target}</small>
            <strong>{target}</strong>
          </span>
        </div>
        <div className="play-side">
          <BigButton className="icon" label={S.fields} onClick={onFields}>
            <GardenIcon />
          </BigButton>
          <BigButton className="icon" label={sound ? S.soundOn : S.soundOff} onClick={() => setSoundOn(!sound)}>
            <SoundArt on={sound} />
          </BigButton>
        </div>
      </div>
      <div className="buds">
        {Array.from({ length: goal }, (_, i) =>
          i < bloomed ? (
            <motion.span key={`f${i}`} className="bud" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', delay: 0.7 }}>
              <FlowerArt petals={target} golden={golden[i]} />
            </motion.span>
          ) : (
            <span key={`b${i}`} className={`bud empty${bloomed === goal - 1 ? ' last' : ''}`} />
          ),
        )}
      </div>
    </header>
  )
}
