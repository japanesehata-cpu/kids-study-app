import type { ReactNode } from 'react'
import { BigButton } from '../lib/BigButton'
import { setSoundOn, useSoundOn } from '../lib/settings'
import { IconArt } from './IconArt'
import { S } from './strings'

export function PartyHeader({ onHome, children }: { onHome: () => void; children?: ReactNode }) {
  const sound = useSoundOn()
  return (
    <header className="party-header">
      <BigButton className="icon" label={S.home} onClick={onHome}>
        <IconArt icon="home" />
      </BigButton>
      {children}
      <BigButton className="icon" label={sound ? S.soundOn : S.soundOff} onClick={() => setSoundOn(!sound)}>
        <IconArt icon={sound ? 'note' : 'note-off'} />
      </BigButton>
    </header>
  )
}
