import type { GuestId } from '../rules/guests'

interface GuestLook {
  emoji: string
  /** Of her picture; all are 460 high. */
  width: number
  /** What falls while she dances: a class of the stylesheet, some followed by a colour. */
  falls: string
}

export const GUEST_HEIGHT = 460
export const GUEST_LOOKS: Record<GuestId, GuestLook> = {
  smallPrincess: { emoji: '👸', width: 274, falls: 'heart' },
  rainbowQueen: { emoji: '🌈', width: 302, falls: 'ball' },
  mermaid: { emoji: '🫧', width: 299, falls: 'bubble' },
  ballerina: { emoji: '🩰', width: 250, falls: 'star pink' },
}
