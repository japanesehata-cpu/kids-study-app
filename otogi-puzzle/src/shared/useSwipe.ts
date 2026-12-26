import { useRef, type PointerEvent } from 'react'

export type SwipeDirection = 'up' | 'down' | 'left' | 'right'

/** Below this many pixels the finger counts as back where it started. */
const DEAD_ZONE = 10

interface Options {
  enabled: boolean
  /** Finger travel, in pixels, that equals one full step. */
  step: () => number
  /** Called while the finger is down; direction is null when it is back at the start. */
  onDrag: (direction: SwipeDirection | null, progress: number) => void
  onSwipe: (direction: SwipeDirection) => void
  onCancel: () => void
  /** Called with what was touched when the finger never went anywhere. A tappable thing uses
   * this and not a button, so that swipes can start on it too. */
  onTap?: (touched: Element) => void
}

/** Reads one-finger swipes anywhere on the element it is attached to. Bringing the finger
 * back before letting go cancels, so a child can look first and decide after. */
export function useSwipe({ enabled, step, onDrag, onSwipe, onCancel, onTap }: Options) {
  const drag = useRef<{ id: number; x: number; y: number; horizontal: boolean | null; touched: Element | null } | null>(null)

  const read = (e: PointerEvent) => {
    const d = drag.current!
    const dx = e.clientX - d.x
    const dy = e.clientY - d.y
    if (Math.hypot(dx, dy) < DEAD_ZONE) {
      d.horizontal = null
      return { direction: null, distance: 0 }
    }
    d.touched = null
    // Once chosen, the axis stays until the finger returns: a wobbly drag must not flip it.
    d.horizontal ??= Math.abs(dx) >= Math.abs(dy)
    const along = d.horizontal ? dx : dy
    const direction: SwipeDirection = d.horizontal ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down'
    return { direction, distance: Math.abs(along) }
  }

  return {
    onPointerDown(e: PointerEvent<HTMLElement>) {
      if (!enabled || drag.current || (e.target as Element).closest('button')) return
      drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, horizontal: null, touched: e.target as Element }
      e.currentTarget.setPointerCapture?.(e.pointerId)
    },
    onPointerMove(e: PointerEvent<HTMLElement>) {
      if (drag.current?.id !== e.pointerId) return
      const { direction, distance } = read(e)
      onDrag(direction, Math.min(distance / step(), 1))
    },
    onPointerUp(e: PointerEvent<HTMLElement>) {
      if (drag.current?.id !== e.pointerId) return
      const { direction, distance } = read(e)
      const { touched } = drag.current
      drag.current = null
      if (enabled && direction && distance >= Math.min(step() * 0.3, 28)) onSwipe(direction)
      else {
        onCancel()
        if (touched) onTap?.(touched)
      }
    },
    onPointerCancel(e: PointerEvent<HTMLElement>) {
      if (drag.current?.id !== e.pointerId) return
      drag.current = null
      onCancel()
    },
  }
}
