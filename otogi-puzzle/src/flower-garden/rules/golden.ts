import { flowerGoal } from './fields'
import { canBloom, flowersOf } from './move'
import type { Board, MovePlan } from './types'

/* Golden flowers reward looking at the board (docs/functional-design.md 3.15): never how
 * fast a child is, only whether a chance to open a flower was passed over. */

/** The share of a field's flowers that must be golden for the golden dance. */
export const DANCE_SHARE = 0.8
/** Every so many golden flowers in a row, a butterfly comes to help. */
export const LAP_EVERY = 3

/** The flowers this swipe opens, golden or not: those of merging fairies first, then those of
 * woken buds. `board` is the one before the swipe. */
export function gild(board: Board, plan: MovePlan): boolean[] {
  const merged = flowersOf(plan) - plan.wakes.length
  // Two pairs at once, or a bud woken, are worth waiting for, so passing over a single flower
  // is forgiven. The flower beside the bud stays ordinary then: where buds sleep, swiping
  // without looking would otherwise end in the dance far too often.
  const golden = !board.missed || merged > 1
  return [...Array<boolean>(merged).fill(golden), ...plan.wakes.map(() => true)]
}

/** Whether a chance has been passed over by the end of this swipe. */
export function misses(board: Board, plan: MovePlan): boolean {
  return flowersOf(plan) === 0 && (board.missed || canBloom(board.cells, board.target))
}

/** How many golden flowers there have been in a row, up to the latest. */
export const run = (golden: boolean[]): number => golden.length - 1 - golden.lastIndexOf(false)

/** Whether the latest flowers completed another set of golden ones in a row. */
export function completesLap(before: boolean[], after: boolean[]): boolean {
  return Math.floor(run(after) / LAP_EVERY) > Math.floor(run(before) / LAP_EVERY)
}

export function earnsDance({ field, golden }: Board): boolean {
  return golden.filter(Boolean).length >= Math.ceil(flowerGoal(field) * DANCE_SHARE)
}
