import { useEffect, useState } from 'react'

/** Shows the hand when no finger has touched or moved for a while, and hides it as soon as
 * one does. A finger that only rests on the screen does not hold it back. `step` starts the
 * waiting again; the first wait can be shorter than the ones after a touch. */
export function useIdleHint(step: string, first: number, again: number): boolean {
  const [idle, setIdle] = useState(false)
  useEffect(() => {
    let timer = setTimeout(() => setIdle(true), first)
    const restart = () => {
      setIdle(false)
      clearTimeout(timer)
      timer = setTimeout(() => setIdle(true), again)
    }
    const signs = ['pointerdown', 'pointermove', 'pointerup']
    for (const sign of signs) window.addEventListener(sign, restart, true)
    return () => {
      setIdle(false)
      clearTimeout(timer)
      for (const sign of signs) window.removeEventListener(sign, restart, true)
    }
  }, [step, first, again])
  return idle
}
