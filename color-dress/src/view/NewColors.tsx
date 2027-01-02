import { motion } from 'framer-motion'
import { COLORS, type Color } from '../rules/colors'
import { DropArt } from './DropArt'
import { IconArt } from './IconArt'

/** What she has made for the first time goes into the book. */
export function NewColors({ colors }: { colors: readonly Color[] }) {
  return (
    <span className="new-colors">
      {colors.map((color, i) => (
        <motion.span key={color} className="new-color" initial={{ scale: 0, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 280, damping: 15, delay: i * 0.16 }}>
          <DropArt color={color} />
          <b>{COLORS[color].name}</b>
        </motion.span>
      ))}
      <motion.span className="into-book" initial={{ scale: 0 }} animate={{ scale: [0, 1.15, 1] }} transition={{ duration: 0.4, delay: 0.5 }}>
        <IconArt icon="book" />
      </motion.span>
    </span>
  )
}
