import { motion } from 'framer-motion'
import type { Guest } from '../rules/guests'
import { usePress } from '../lib/usePress'
import { GuestArt } from './GuestArt'
import { GUEST_NAMES } from './strings'
import { useJoy } from './useJoy'

/** A guest who answers a touch in its own way. */
export function Visitor({ guest, onTouch }: { guest: Guest; onTouch?: () => void }) {
  const { controls, rejoice } = useJoy(guest)
  const press = usePress(onTouch ?? rejoice)
  return (
    <button type="button" className="plain-button visitor" aria-label={GUEST_NAMES[guest]} {...press}>
      <motion.span className="visitor-body" animate={controls}>
        <GuestArt guest={guest} />
      </motion.span>
    </button>
  )
}
