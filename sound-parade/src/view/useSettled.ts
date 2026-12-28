import { useEffect, useRef, useState } from 'react'

/** So long the hand has to rest until what was hit is the answer: long enough for somebody who
 * thinks before every hit. The same in sound-parade.css (.filling). */
export const SETTLE_MS = 3000

interface Waiting {
  ms?: number
  /** Any touch on the screen starts the waiting again, and not only a new `hits`. */
  anyTouch?: boolean
}

/** Calls `onSettled` when nothing has been touched for a while after the last hit. `hits` grows
 * with every hit; `null` when there is nothing to wait for. Returns a number that changes
 * whenever the waiting starts again. */
export function useSettled(hits: number | null, onSettled: () => void, { ms = SETTLE_MS, anyTouch = true }: Waiting = {}): number {
  const [serial, setSerial] = useState(0)
  const act = useRef(onSettled)
  useEffect(() => {
    act.current = onSettled
  })
  useEffect(() => {
    if (hits === null) return
    let timer: ReturnType<typeof setTimeout>
    const wait = () => {
      clearTimeout(timer)
      setSerial((n) => n + 1)
      // Nobody has answered by putting the phone away.
      if (!document.hidden) timer = setTimeout(() => act.current(), ms)
    }
    wait()
    if (anyTouch) window.addEventListener('pointerdown', wait, true)
    document.addEventListener('visibilitychange', wait)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('pointerdown', wait, true)
      document.removeEventListener('visibilitychange', wait)
    }
  }, [hits, ms, anyTouch])
  return serial
}
