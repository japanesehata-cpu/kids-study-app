import type { ReactNode } from 'react'
import { BigButton } from '../lib/BigButton'
import { setSoundOn, useSoundOn } from '../lib/settings'
import { S } from './strings'

export function SoupHeader({ onHome, children }: { onHome: () => void; children?: ReactNode }) {
  const sound = useSoundOn()
  return (
    <header className="soup-header">
      <BigButton className="icon" label={S.home} onClick={onHome}>
        🏠
      </BigButton>
      {children}
      <BigButton className="icon" label={sound ? S.soundOn : S.soundOff} onClick={() => setSoundOn(!sound)}>
        {sound ? '🔔' : '🔕'}
      </BigButton>
    </header>
  )
}
