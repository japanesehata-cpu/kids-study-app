import { motion } from 'framer-motion'
import { useEffect, useRef } from 'react'
import type { Guest } from '../rules/guests'
import { usePress } from '../lib/usePress'
import { GuestArt } from './GuestArt'
import { GUEST_NAMES } from './strings'
import { useJoy } from './useJoy'

const NEVER: number[] = []

/** A guest who answers a touch in its own way, and does the same by itself `cheers` (in ms)
 * after it has appeared. */
export function Visitor({ guest, onTouch, cheers = NEVER }: { guest: Guest; onTouch?: () => void; cheers?: number[] }) {
  const { controls, rejoice } = useJoy(guest)
  const cheer = useRef(rejoice)
  useEffect(() => {
    const timers = cheers.map((ms) => setTimeout(() => cheer.current(), ms))
    return () => timers.forEach(clearTimeout)
  }, [cheers])
  const press = usePress(onTouch ?? rejoice)
  return (
    <button type="button" className="plain-button visitor" aria-label={GUEST_NAMES[guest]} {...press}>
      <motion.span className="visitor-body" animate={controls}>
        <GuestArt guest={guest} />
      </motion.span>
    </button>
  )
}
