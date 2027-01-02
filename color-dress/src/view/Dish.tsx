import { motion } from 'framer-motion'
import { usePress } from '../lib/usePress'
import { COLORS, DISH_SIZE, colorOf, mixOf, type Drop } from '../rules/colors'
import type { Wanted } from '../rules/splits'
import { DropArt } from './DropArt'
import { IconArt } from './IconArt'
import { S, takeName } from './strings'

interface Props {
  /** Nothing is wanted for a dress of her own. */
  wanted: Wanted | null
  drops: readonly Drop[]
  /** The place of a drop that has just been poured in. */
  fresh: number | null
  /** The drop that should go back. */
  hint: number | null
  /** Counts the drops that found no room: each time the dish shakes. */
  refused: number
  busy: boolean
  onTake: (index: number) => void
}

/** The part that is open: what it should look like, what it looks like, and what is in it. The
 * two colors lie side by side with nothing in between, so that they can be compared. */
export function Dish({ wanted, drops, fresh, hint, refused, busy, onTake }: Props) {
  const mixed = drops.length > 0 ? colorOf(mixOf(drops)) : null
  // Ends in two places by turns, or the same shake would not play twice.
  const shake = refused > 0 ? { x: [0, -7, 7, -5, 5, refused % 2 ? 0 : 0.01] } : undefined
  return (
    <motion.div className="dish" role="group" aria-label={S.dish} animate={shake} transition={{ duration: 0.35 }}>
      <span className="swatches">
        {wanted && (
          <span className="swatch wanted">
            <i style={{ background: wanted === '?' ? '#fff' : COLORS[wanted].hex }}>{wanted === '?' && '？'}</i>
            <b>{wanted !== '?' && COLORS[wanted].name}</b>
            <em>
              <IconArt icon="dress" />
            </em>
          </span>
        )}
        <span className="swatch mixed">
          <i className={mixed ? '' : 'bare'} style={{ background: mixed ? COLORS[mixed].hex : undefined }} />
          <b>{mixed && COLORS[mixed].name}</b>
        </span>
      </span>
      <span className="drops">
        {Array.from({ length: DISH_SIZE }, (_, i) => (
          <span key={i} className="place">
            {drops[i] && <DishDrop key={`${i}-${drops[i]}`} drop={drops[i]} fresh={fresh === i} hint={hint === i} busy={busy} onTake={() => onTake(i)} />}
          </span>
        ))}
      </span>
    </motion.div>
  )
}

function DishDrop({ drop, fresh, hint, busy, onTake }: { drop: Drop; fresh: boolean; hint: boolean; busy: boolean; onTake: () => void }) {
  const press = usePress(onTake)
  return (
    <button type="button" className={`drop${hint ? ' hint' : ''}`} aria-label={takeName(drop)} disabled={busy} {...press}>
      <motion.span className="drop-in" initial={fresh ? { y: -46, scale: 0.6 } : false} animate={{ y: 0, scale: 1 }} transition={{ duration: 0.28, ease: 'easeIn' }}>
        <DropArt color={drop} />
      </motion.span>
    </button>
  )
}
