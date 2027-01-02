import { motion } from 'framer-motion'
import { useState } from 'react'
import { BigButton } from '../lib/BigButton'
import { BOOK, COLORS, dropsOf, type Color, type Mix } from '../rules/colors'
import { loadSave } from '../state/save'
import { Backdrop } from './Backdrop'
import { DropArt } from './DropArt'
import { Header } from './Header'
import { IconArt } from './IconArt'
import { Petals } from './Petals'
import { S } from './strings'

export function ColorBookScreen({ onHome }: { onHome: () => void }) {
  const [colors] = useState(() => loadSave().colors)
  const [open, setOpen] = useState<Color | null>(null)
  return (
    <div className="screen book">
      <Backdrop name="workshop" />
      <Header onHome={onHome} />
      <div className="colors">
        {BOOK.map((color) =>
          colors[color] ? (
            <BigButton key={color} className="color" label={COLORS[color].name} onClick={() => setOpen(color)}>
              <DropArt color={color} />
            </BigButton>
          ) : (
            <span key={color} className="color" role="img" aria-label={S.unknown}>
              <DropArt color={null} />
            </span>
          ),
        )}
      </div>
      {BOOK.every((color) => colors[color]) && <Petals />}
      {open && <Recipe color={open} mix={colors[open]!} onClose={() => setOpen(null)} />}
    </div>
  )
}

/** The color, its name, and how she made it the first time. */
function Recipe({ color, mix, onClose }: { color: Color; mix: Mix; onClose: () => void }) {
  return (
    <div className="overlay recipe" onClick={onClose}>
      <motion.div className="recipe-card" role="dialog" aria-label={COLORS[color].name} initial={{ scale: 0.5 }} animate={{ scale: 1 }} transition={{ duration: 0.22 }}>
        <span className="recipe-color">
          <DropArt color={color} />
        </span>
        <b>{COLORS[color].name}</b>
        <span className="recipe-mix">
          {dropsOf(mix).map((drop, i) => (
            <DropArt key={i} color={drop} />
          ))}
        </span>
      </motion.div>
      <BigButton className="icon" label={S.close} onClick={onClose}>
        <IconArt icon="arrow" back />
      </BigButton>
    </div>
  )
}
