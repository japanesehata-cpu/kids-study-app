import type { Part } from '../rules/orders'

/** In percent of the frame that every person is drawn in. */
export interface Box {
  left: number
  top: number
  width: number
  height: number
}

/* Where to touch. Larger than what is drawn, above all for the small parts
 * (docs/architecture.md 4). The ribbon lies on top of the skirt. */
export const TOUCH: Record<Part, Box> = {
  sleeves: { left: 12, top: 31, width: 76, height: 21 },
  ribbon: { left: 34, top: 52, width: 32, height: 21 },
  skirt: { left: 10, top: 52, width: 80, height: 43 },
}

/** The middle of what is drawn. */
export const MIDDLE: Record<Part, { left: number; top: number }> = {
  sleeves: { left: 50, top: 49 },
  ribbon: { left: 50, top: 59 },
  skirt: { left: 50, top: 80 },
}

/** What the card of the wish shows: the dress, without the face. */
export const DRESS: Box = { left: 10, top: 42, width: 80, height: 52 }
