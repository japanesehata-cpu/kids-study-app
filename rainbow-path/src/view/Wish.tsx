import { useEffect, useRef } from 'react'
import { IconStar } from './StarArt'
import { S } from './strings'
import { sayNumber } from './voice'

/** The number is said when the bubble has popped up. */
export const SAY_AFTER_MS = 700

/** How many stars the unicorn wants, as a number and aloud. A touch says it again. */
export function Wish({ target, running }: { target: number; running: boolean }) {
  const said = useRef(false)
  useEffect(() => {
    // Off already: from now on the voice counts the stars.
    if (running) said.current = true
    if (said.current) return
    const timer = setTimeout(() => {
      said.current = true
      sayNumber(target)
    }, SAY_AFTER_MS)
    return () => clearTimeout(timer)
  }, [target, running])
  return (
    <button type="button" className="wish" aria-label={`${S.wish} ${target}`} onClick={() => !running && sayNumber(target)}>
      <span className="wish-star"><IconStar /></span>
      <span className="wish-number">{target}</span>
    </button>
  )
}
