import { useMotionValue, animate, type MotionValue } from 'framer-motion'
import { useRef, type MouseEvent, type PointerEvent } from 'react'

/** Counts the touches of one screen, to tell a finger that plays from one that only holds
 * the phone. Nothing is ever locked: every thing follows its own finger. */
export interface Touches {
  begin: () => number
  othersSince: (touch: number) => boolean
}

export function createTouches(): Touches {
  let count = 0
  return {
    begin: () => ++count,
    othersSince: (touch) => count > touch,
  }
}

interface Options {
  touches: Touches
  /** How far a finger may slip and still have tapped, in pixels. */
  slack: number
  onHold?: () => void
  onTap: (el: HTMLElement) => void
  /** Return true when the drop was used; otherwise the thing floats back. */
  onDrop: (el: HTMLElement, moved: { x: number; y: number }) => boolean
}

/** Held this long while other fingers played, a finger was holding the phone, not tapping. */
const RESTING_MS = 800

interface Hold {
  id: number
  x: number
  y: number
  far: boolean
  touch: number
  since: number
}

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

/** Tap it or carry it. */
export function useCarry({ touches, slack, onHold, onTap, onDrop }: Options): Carry {
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const hold = useRef<Hold | null>(null)
  const byPointer = useRef(false)

  const floatBack = () => {
    const spring = { type: 'spring', stiffness: 260, damping: 20 } as const
    void animate(x, 0, spring)
    void animate(y, 0, spring)
  }
  const release = (e: PointerEvent<HTMLElement>) => {
    const held = hold.current
    if (held?.id !== e.pointerId) return null
    hold.current = null
    return held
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
        // Being carried already. A finger that merely rests here gives way to the new one.
        if (hold.current?.far) return
        hold.current = { id: e.pointerId, x: e.clientX, y: e.clientY, far: false, touch: touches.begin(), since: performance.now() }
        x.stop()
        y.stop()
        e.currentTarget.setPointerCapture?.(e.pointerId)
        onHold?.()
      },
      onPointerMove: (e) => {
        const held = hold.current
        if (held?.id !== e.pointerId) return
        const dx = e.clientX - held.x
        const dy = e.clientY - held.y
        if (Math.hypot(dx, dy) > slack) held.far = true
        x.set(dx)
        y.set(dy)
      },
      onPointerUp: (e) => {
        const held = release(e)
        if (!held) return
        const moved = { x: e.clientX - held.x, y: e.clientY - held.y }
        if (!held.far && Math.hypot(moved.x, moved.y) <= slack) {
          const resting = performance.now() - held.since > RESTING_MS && touches.othersSince(held.touch)
          if (!resting) onTap(e.currentTarget)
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
