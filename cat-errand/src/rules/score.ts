import type { Run } from './round'

/* Points (docs/functional-design.md 3.11): all of them tens. Only setting out without having
 * thought costs something; thinking for long never does. */

const CELL = 10
/** Times how many errands in a row were settled by the first walk. Without an end, so that the
 * highest score can always be beaten. */
const ROW = 20

export interface Score {
  /** For the cells the kitten has gone. */
  way: number
  /** So many errands in a row, this one included, were settled by the first walk. */
  row: number
  bonus: number
  total: number
}

export function scoreOf(run: Run, rowBefore: number): Score {
  const way = run.steps.reduce((sum, step) => sum + (step.jump ? 2 : 1), 0) * CELL
  const row = run.first ? rowBefore + 1 : 0
  const bonus = row * ROW
  return { way, row, bonus, total: way + bonus }
}
