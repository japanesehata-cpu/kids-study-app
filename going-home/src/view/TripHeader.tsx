import { BigButton } from '../lib/BigButton'
import { setSoundOn, useSoundOn } from '../lib/settings'
import { ROUNDS_PER_TRIP } from '../rules/rounds'
import { IconArt } from './IconArt'
import { PictureArt } from './PictureArt'
import { S } from './strings'

/** `step`: how much of the way is done. At its end stands the house. */
export function TripHeader({ onHome, step }: { onHome: () => void; step?: number }) {
  const sound = useSoundOn()
  return (
    <header className="trip-header">
      <BigButton className="icon" label={S.home} onClick={onHome}>
        <IconArt icon="home" />
      </BigButton>
      {step !== undefined && (
        <span className="steps" aria-hidden="true">
          {Array.from({ length: ROUNDS_PER_TRIP }, (_, i) => (
            <span key={i} className={i < step ? 'step done' : 'step'}>
              <IconArt icon="paw" />
            </span>
          ))}
          <span className={step >= ROUNDS_PER_TRIP ? 'step goal done' : 'step goal'}>
            <PictureArt name="house" emoji="🏡" />
          </span>
        </span>
      )}
      <BigButton className="icon" label={sound ? S.soundOn : S.soundOff} onClick={() => setSoundOn(!sound)}>
        <IconArt icon={sound ? 'note' : 'note-off'} />
      </BigButton>
    </header>
  )
}
