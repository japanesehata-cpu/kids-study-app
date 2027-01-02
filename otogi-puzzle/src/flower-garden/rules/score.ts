import type { Board } from './types'
import { flowerGoal } from './fields'

/* Points (docs/functional-design.md 3.17): what makes a child want to look once more before
 * swiping. All of them are tens, so that they can be read and added up by a five-year-old. */

const FLOWER = 10
/** Golden flowers in a row are worth more and more, up to the last of these. */
const GOLDEN = [20, 30, 40, 50]
/** When the field is done, for every cell left empty: a board kept tidy to the end is worth
 * more, and there is always a little more to win. */
const ROOM = 10

/** What each flower is worth, in the order they opened. */
export function pointsOf(golden: boolean[]): number[] {
  let run = 0
  return golden.map((isGolden) => {
    run = isGolden ? run + 1 : 0
    return isGolden ? GOLDEN[Math.min(run, GOLDEN.length) - 1] : FLOWER
  })
}

const sum = (numbers: number[]) => numbers.reduce((a, b) => a + b, 0)

export const isFilled = ({ field, bloomed }: Pick<Board, 'field' | 'bloomed'>): boolean => bloomed >= flowerGoal(field)

/** What the empty cells bring: nothing before the field is done. */
export const roomPoints = (board: Pick<Board, 'field' | 'bloomed' | 'cells'>): number =>
  isFilled(board) ? board.cells.filter((cell) => !cell).length * ROOM : 0

/** What the flowers have brought so far. */
export const flowerPoints = (board: Pick<Board, 'golden'>): number => sum(pointsOf(board.golden))

export const scoreOf = (board: Pick<Board, 'field' | 'bloomed' | 'golden' | 'cells'>): number => flowerPoints(board) + roomPoints(board)
