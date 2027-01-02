/* Points (docs/functional-design.md 3.12): all of them tens. Only using up the drops without
 * having thought costs something; taking time and being helped never does. */

const DROP = 10
/** Times how many dresses in a row were right at the first go. Without an end, so that the
 * highest score can always be beaten. */
const ROW = 20

export interface Score {
  /** So many dresses in a row, this one included, were right at the first go. */
  row: number
  points: number
}

/** `tries`: how often the drops were used up and it was not right yet. */
export function scoreOf(drops: number, tries: number, rowBefore: number): Score {
  const row = tries === 0 ? rowBefore + 1 : 0
  return { row, points: drops * DROP + row * ROW }
}
