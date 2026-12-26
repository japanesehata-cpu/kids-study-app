import type { GuestId } from '../rules/guests'
import { GUEST_HEIGHT, GUEST_LOOKS } from './guests'
import { Picture } from './Picture'

/** One of the princesses who come to the golden dance. */
export function GuestArt({ guest }: { guest: GuestId }) {
  const { emoji, width } = GUEST_LOOKS[guest]
  return (
    <svg viewBox={`0 0 ${width} ${GUEST_HEIGHT}`} aria-hidden="true">
      <Picture name={guest} width={width} height={GUEST_HEIGHT}>
        <text x={width / 2} y={GUEST_HEIGHT * 0.7} fontSize={width * 0.8} textAnchor="middle">
          {emoji}
        </text>
      </Picture>
    </svg>
  )
}
