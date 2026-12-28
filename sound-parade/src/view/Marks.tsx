import { motion } from 'framer-motion'
import { EIGHTH_SECONDS, beatsOf } from '../rules/score'
import { IconArt } from './IconArt'

interface Props {
  count: number
  /** They come up one by one, in time with the sound, whenever this changes. */
  cue: number
  /** Tapped ones do not wait for their beat. */
  atOnce: boolean
  /** So many, from the left, glow. */
  lit?: number
  /** They fill with color until they are the answer, from the start whenever this changes. */
  filling?: number
}

/** One note for every time the friend sounds. They stay, so that they can be counted. */
export function Marks({ count, cue, atOnce, lit = 0, filling }: Props) {
  if (count === 0) return null
  const beats = beatsOf(count)
  return (
    <span className="marks" aria-hidden="true">
      {filling !== undefined && <span key={`filling-${filling}`} className="filling" />}
      {Array.from({ length: count }, (_, i) => (
        <motion.span
          key={`${cue}-${i}`} className={i < lit ? 'mark lit' : 'mark'} initial={{ scale: 0, opacity: 0 }} animate={{ scale: [0, 1.5, 1], opacity: 1 }}
          transition={{ duration: 0.28, delay: cue > 0 && !atOnce ? beats[i] * EIGHTH_SECONDS : 0 }}
        >
          <IconArt icon="note" />
        </motion.span>
      ))}
    </span>
  )
}
