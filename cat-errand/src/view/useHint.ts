import { useEffect, useState } from 'react'

export const HINT_AFTER_MS = 12000
/** After so many walks in a row that did not arrive, help comes without waiting. */
export const TRIES_MAX = 2
/** After so many it comes again soon after every touch, so that nobody stays stuck. */
export const TRIES_STUCK = 4
export const HINT_AGAIN_MS = 1500

/** True while help is wanted: after a long quiet, or right after too many tries. Any touch
 * sends it away. `resting` is false while the kitten is on its way. */
export function useHint(resting: boolean, tries: number): boolean {
  const [wanted, setWanted] = useState(false)
  useEffect(() => {
    if (!resting) return
    const stuck = tries >= TRIES_STUCK
    const soon = stuck || (tries > 0 && tries % TRIES_MAX === 0)
    let timer = setTimeout(() => setWanted(true), soon ? 500 : HINT_AFTER_MS)
    const restart = () => {
      setWanted(false)
      clearTimeout(timer)
      timer = setTimeout(() => setWanted(true), stuck ? HINT_AGAIN_MS : HINT_AFTER_MS)
    }
    window.addEventListener('pointerdown', restart, true)
    return () => {
      setWanted(false)
      clearTimeout(timer)
      window.removeEventListener('pointerdown', restart, true)
    }
  }, [resting, tries])
  return wanted
}
