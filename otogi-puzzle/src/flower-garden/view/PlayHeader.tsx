import { motion } from 'framer-motion'
import { BigButton } from '../../shared/BigButton'
import { setSoundOn, useSoundOn } from '../../shared/settings'
import { FlowerArt } from './FlowerArt'
import { S } from './strings'

interface Props {
  target: number
  bloomed: number
  golden?: boolean[]
  goal: number
  onHome: () => void
  onFields: () => void
}

export function PlayHeader({ target, bloomed, golden = [], goal, onHome, onFields }: Props) {
  const sound = useSoundOn()
  return (
    <header className="play-header">
      <div className="play-buttons">
        <BigButton className="icon" label={S.home} onClick={onHome}>
          🏠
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
            🌷
          </BigButton>
          <BigButton className="icon" label={sound ? S.soundOn : S.soundOff} onClick={() => setSoundOn(!sound)}>
            {sound ? '🔔' : '🔕'}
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
