import { useRef } from 'react'

/** A palm or a second finger comes down almost together with the first, which is still there. */
const TOGETHER_MS = 80

/** For everything that sounds: acts when the finger comes down, not when it leaves. The click
 * that follows is not a second touch, but one without a finger (a keyboard, VoiceOver) counts. */
export function useTouch(onTouch: () => void) {
  const touchedAt = useRef(-Infinity)
  /** Fingers whose click is still to come. */
  const clicks = useRef(0)
  const fingers = useRef(0)
  const lift = () => {
    fingers.current = Math.max(0, fingers.current - 1)
  }
  return {
    onPointerDown: () => {
      clicks.current++
      const now = performance.now()
      const together = fingers.current > 0 && now - touchedAt.current < TOGETHER_MS
      fingers.current++
      if (together) return
      touchedAt.current = now
      onTouch()
    },
    onPointerUp: lift,
    onPointerCancel: lift,
    onClick: () => {
      if (clicks.current > 0) clicks.current--
      else onTouch()
    },
  }
}
