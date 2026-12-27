import { useRef } from 'react'

/** For everything that sounds: acts when the finger comes down, not when it leaves. The click
 * that follows is not a second touch, but one without a finger (a keyboard, VoiceOver) counts. */
export function useTouch(onTouch: () => void) {
  const touchedAt = useRef(-Infinity)
  return {
    onPointerDown: () => {
      touchedAt.current = performance.now()
      onTouch()
    },
    onClick: () => {
      if (performance.now() - touchedAt.current > 700) onTouch()
      touchedAt.current = -Infinity
    },
  }
}
