import { useEffect, useState } from 'react'

export const HINT_AFTER_MS = 5000

/** Shows the hand when no finger has touched or moved for a while, and hides it as soon as
 * one does. A finger that only rests on the screen does not hold it back. `step` starts the
 * waiting again. */
export function useIdleHint(step: string, ms = HINT_AFTER_MS): boolean {
  const [idle, setIdle] = useState(false)
  useEffect(() => {
    let timer = setTimeout(() => setIdle(true), ms)
    const restart = () => {
      setIdle(false)
      clearTimeout(timer)
      timer = setTimeout(() => setIdle(true), HINT_AFTER_MS)
    }
    const signs = ['pointerdown', 'pointermove', 'pointerup']
    for (const sign of signs) window.addEventListener(sign, restart, true)
    return () => {
      setIdle(false)
      clearTimeout(timer)
      for (const sign of signs) window.removeEventListener(sign, restart, true)
    }
  }, [step, ms])
  return idle
}
