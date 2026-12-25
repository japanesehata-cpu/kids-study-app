import { COUNT_MAX } from './treats'

/** How large the numbers may get, and how it has gone since that last changed: guests in a
 * row who got it right at the first bell (above zero) or did not (below). */
export interface Level {
  max: number
  streak: number
}

export const FIRST_MAX = 5
export const MIN_MAX = 3
const UP_AFTER = 3
const DOWN_AFTER = 2

export function adapt({ max, streak }: Level, right: boolean): Level {
  const next = right ? Math.max(0, streak) + 1 : Math.min(0, streak) - 1
  if (next >= UP_AFTER) return { max: Math.min(COUNT_MAX, max + 1), streak: 0 }
  if (next <= -DOWN_AFTER) return { max: Math.max(MIN_MAX, max - 1), streak: 0 }
  return { max, streak: next }
}
