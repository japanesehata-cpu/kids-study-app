import type { ReactNode } from 'react'
import { playTap } from './audio'

interface Props {
  onClick: () => void
  children: ReactNode
  className?: string
  /** Needed when the button shows only a picture. */
  label?: string
}

export function BigButton({ onClick, children, className = '', label }: Props) {
  return (
    <button
      type="button"
      className={`big-button ${className}`}
      aria-label={label}
      onClick={() => {
        playTap()
        onClick()
      }}
    >
      {children}
    </button>
  )
}
