import { BigButton } from '../lib/BigButton'
import { setSoundOn, useSoundOn } from '../lib/settings'
import { SET } from '../rules/people'
import { IconArt } from './IconArt'
import { S } from './strings'

/** `done`: how many of the five dresses are ready. */
export function Header({ onHome, done }: { onHome: () => void; done?: number }) {
  const sound = useSoundOn()
  return (
    <header className="header">
      <BigButton className="icon" label={S.home} onClick={onHome}>
        <IconArt icon="home" />
      </BigButton>
      {done !== undefined && (
        <span className="steps" aria-hidden="true">
          {Array.from({ length: SET }, (_, i) => (
            <span key={i} className={i < done ? 'step done' : 'step'}>
              <IconArt icon="dress" />
            </span>
          ))}
        </span>
      )}
      <BigButton className="icon" label={sound ? S.soundOn : S.soundOff} onClick={() => setSoundOn(!sound)}>
        <IconArt icon={sound ? 'note' : 'note-off'} />
      </BigButton>
    </header>
  )
}
