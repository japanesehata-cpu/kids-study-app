import { useEffect, useRef, type PointerEvent } from 'react'

/** A small finger slides while it presses: this far from where it began still counts. */
export const SLIP = 40
const CLICK_WAIT_MS = 80
const LATE_CLICK_MS = 500

/** Like onClick, but a press that slipped counts too. Browsers send no click for those, so
 * when none has come shortly after the finger lifts, the press is made up for here. Waiting
 * for it matters: acting at once would let the click land on whatever screen comes next. */
export function usePress(onPress: () => void) {
  const start = useRef<{ id: number; x: number; y: number } | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const madeUpAt = useRef(-Infinity)
  useEffect(() => () => clearTimeout(timer.current), [])

  return {
    onPointerDown: (e: PointerEvent) => {
      start.current = { id: e.pointerId, x: e.clientX, y: e.clientY }
    },
    onPointerUp: (e: PointerEvent) => {
      const from = start.current
      if (from?.id !== e.pointerId) return
      start.current = null
      if (Math.hypot(e.clientX - from.x, e.clientY - from.y) > SLIP) return
      clearTimeout(timer.current)
      timer.current = setTimeout(() => {
        madeUpAt.current = performance.now()
        onPress()
      }, CLICK_WAIT_MS)
    },
    onPointerCancel: () => {
      start.current = null
    },
    onClick: () => {
      clearTimeout(timer.current)
      if (performance.now() - madeUpAt.current > LATE_CLICK_MS) onPress()
    },
  }
}
