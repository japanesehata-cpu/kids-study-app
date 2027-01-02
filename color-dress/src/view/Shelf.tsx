import { usePress } from '../lib/usePress'
import { DROPS, type Drop, type Mix } from '../rules/colors'
import { DropArt } from './DropArt'
import { IconArt } from './IconArt'
import { PictureArt } from './PictureArt'
import { S, bottleName } from './strings'

interface Props {
  shelf: Mix
  /** Whether the yellow bottle is there. */
  yellow: boolean
  hint: Drop | null
  /** For the very first dress, a hand shows what to do. */
  hand: boolean
  busy: boolean
  onPour: (drop: Drop) => void
}

export function Shelf({ shelf, yellow, hint, hand, busy, onPour }: Props) {
  return (
    <div className="shelf" role="group" aria-label={S.shelf}>
      {DROPS.map((drop, i) => (yellow || drop !== 'yellow') && <Bottle key={drop} drop={drop} left={shelf[i]} hint={hint === drop} hand={hand && hint === drop} busy={busy} onPour={onPour} />)}
    </div>
  )
}

const EMOJI: Record<Drop, string> = { red: '🔴', blue: '🔵', yellow: '🟡', white: '⚪' }

function Bottle({ drop, left, hint, hand, busy, onPour }: { drop: Drop; left: number; hint: boolean; hand: boolean; busy: boolean; onPour: (drop: Drop) => void }) {
  const press = usePress(() => onPour(drop))
  return (
    <button type="button" className={`bottle ${drop}${hint ? ' hint' : ''}`} aria-label={bottleName(drop, left)} disabled={busy || left === 0} {...press}>
      <span className="glass">
        <PictureArt name={`bottle-${drop}`} emoji={EMOJI[drop]} />
      </span>
      <b>{left}</b>
      <span className="left">
        {Array.from({ length: left }, (_, i) => (
          <DropArt key={i} color={drop} />
        ))}
      </span>
      {hand && (
        <span className="guide-hand">
          <IconArt icon="hand" />
        </span>
      )}
    </button>
  )
}
