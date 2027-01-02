import type { Round, Run } from './round'

/* Points (docs/functional-design.md 3.11): all of them tens. Only trying without having
 * looked costs something; thinking for long never does. */

const CELL = 10
const STAR = 10
/** Times how many rounds in a row were settled by the first run. Without an end, so that the
 * highest score can always be beaten. */
const ROW = 20

export interface Score {
  /** For the rainbow's cells, or for the stars. */
  road: number
  /** So many rounds in a row, this one included, were settled by the first run. */
  row: number
  bonus: number
  total: number
}

export function scoreOf(round: Round, run: Run, rowBefore: number): Score {
  const road = round.kind === 'stars' ? round.target * STAR : run.ways.reduce((sum, way) => sum + way.steps.length, 0) * CELL
  const row = run.first ? rowBefore + 1 : 0
  const bonus = row * ROW
  return { road, row, bonus, total: road + bonus }
}
