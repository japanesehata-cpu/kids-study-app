import { useMotionValue, animate, type MotionValue } from 'framer-motion'
import { useRef, type MouseEvent, type PointerEvent } from 'react'

/** Shared by everything on one screen that can be carried: which pointer holds something. */
export interface CarryLock {
  take: (pointer: number) => boolean
  holds: (pointer: number) => boolean
  free: () => void
}

export function createLock(): CarryLock {
  let holder: number | null = null
  return {
    take: (pointer) => {
      if (holder !== null) return false
      holder = pointer
      return true
    },
    holds: (pointer) => holder === pointer,
    free: () => {
      holder = null
    },
  }
}

interface Options {
  lock: CarryLock
  onHold?: () => void
  onTap: (el: HTMLElement) => void
  /** Return true when the drop was used; otherwise the thing floats back. */
  onDrop: (el: HTMLElement, moved: { x: number; y: number }) => boolean
}

/** A small finger rarely stays still, so a touch counts as a tap up to this many pixels. */
const TAP_SLACK = 12

interface Carry {
  x: MotionValue<number>
  y: MotionValue<number>
  handlers: {
    onPointerDown: (e: PointerEvent<HTMLElement>) => void
    onPointerMove: (e: PointerEvent<HTMLElement>) => void
    onPointerUp: (e: PointerEvent<HTMLElement>) => void
    onPointerCancel: (e: PointerEvent<HTMLElement>) => void
    onLostPointerCapture: (e: PointerEvent<HTMLElement>) => void
    onClick: (e: MouseEvent<HTMLElement>) => void
  }
}

/** Tap it or carry it. Only the first finger counts: a three-year-old holds the phone with
 * the other hand's fingers on the screen. */
export function useCarry({ lock, onHold, onTap, onDrop }: Options): Carry {
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const from = useRef<{ x: number; y: number; far: boolean } | null>(null)
  const byPointer = useRef(false)

  const floatBack = () => {
    const spring = { type: 'spring', stiffness: 260, damping: 20 } as const
    void animate(x, 0, spring)
    void animate(y, 0, spring)
  }
  const release = (e: PointerEvent<HTMLElement>) => {
    if (!lock.holds(e.pointerId) || !from.current) return null
    const start = from.current
    lock.free()
    from.current = null
    return start
  }
  const cancel = (e: PointerEvent<HTMLElement>) => {
    if (release(e)) floatBack()
  }

  return {
    x,
    y,
    handlers: {
      onPointerDown: (e) => {
        // Set even for a finger that is ignored, or its click would count after all.
        byPointer.current = true
        if (!lock.take(e.pointerId)) return
        from.current = { x: e.clientX, y: e.clientY, far: false }
        x.stop()
        y.stop()
        e.currentTarget.setPointerCapture?.(e.pointerId)
        onHold?.()
      },
      onPointerMove: (e) => {
        const start = from.current
        if (!lock.holds(e.pointerId) || !start) return
        const dx = e.clientX - start.x
        const dy = e.clientY - start.y
        if (Math.hypot(dx, dy) > TAP_SLACK) start.far = true
        x.set(dx)
        y.set(dy)
      },
      onPointerUp: (e) => {
        const start = release(e)
        if (!start) return
        const moved = { x: e.clientX - start.x, y: e.clientY - start.y }
        if (!start.far && Math.hypot(moved.x, moved.y) <= TAP_SLACK) {
          onTap(e.currentTarget)
          floatBack()
        } else if (onDrop(e.currentTarget, moved)) {
          x.set(0)
          y.set(0)
        } else {
          floatBack()
        }
      },
      onPointerCancel: cancel,
      onLostPointerCapture: cancel,
      // A click without a touch before it comes from VoiceOver or a keyboard.
      onClick: (e) => {
        if (byPointer.current) byPointer.current = false
        else onTap(e.currentTarget)
      },
    },
  }
}
