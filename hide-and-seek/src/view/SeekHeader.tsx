import { BigButton } from '../lib/BigButton'
import { setSoundOn, useSoundOn } from '../lib/settings'
import type { Friend } from '../rules/friends'
import { GAME_SIZE } from '../rules/rounds'
import { FriendArt } from './FriendArt'
import { IconArt } from './IconArt'
import { S } from './strings'

export function SeekHeader({ onHome, party }: { onHome: () => void; party?: Friend[] }) {
  const sound = useSoundOn()
  return (
    <header className="seek-header">
      <BigButton className="icon" label={S.home} onClick={onHome}>
        <IconArt icon="home" />
      </BigButton>
      {party && (
        <span className="faces" aria-hidden="true">
          {Array.from({ length: GAME_SIZE }, (_, i) => (
            <span key={i} className="face">
              {party[i] && <FriendArt friend={party[i]} />}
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
