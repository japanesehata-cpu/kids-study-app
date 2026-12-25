import type { ReactNode } from 'react'
import { playTap } from './audio'
import { usePress } from './usePress'

interface Props {
  onClick: () => void
  children: ReactNode
  className?: string
  /** Needed when the button shows only a picture. */
  label?: string
}

export function BigButton({ onClick, children, className = '', label }: Props) {
  const press = usePress(() => {
    playTap()
    onClick()
  })
  return (
    <button type="button" className={`big-button ${className}`} aria-label={label} {...press}>
      {children}
    </button>
  )
}
