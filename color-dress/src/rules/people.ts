/* Everybody who wears a dress. The guests go by their hair. */
export const GUESTS = ['curls', 'bob', 'braids', 'buns', 'waves'] as const
export type Guest = (typeof GUESTS)[number]
export type Wearer = Guest | 'coco'
export const WEARERS: readonly Wearer[] = [...GUESTS, 'coco']

/** A set is one dress for every guest, one for Coco, and the ball. */
export const SET = GUESTS.length

/** All of them come once in every set, and each time another one is the first. */
export const guestOf = (dressed: number): Guest => GUESTS[(dressed + Math.floor(dressed / SET)) % SET]

/** The third dress of a set is a little different. */
const ODD_ONE = 2
export function kindOf(dressed: number): 'order' | 'fix' | 'surprise' {
  if (dressed % SET !== ODD_ONE) return 'order'
  return Math.floor(dressed / SET) % 2 === 0 ? 'fix' : 'surprise'
}
