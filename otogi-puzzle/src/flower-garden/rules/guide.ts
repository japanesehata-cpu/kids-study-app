import { CELL_COUNT } from './fields'
import type { Cells, Direction, Piece } from './types'

/* The first-time lesson, on the bottom row so that every piece rests against an edge:
 * 3 slides next to 2, they become 5, and a 2 coming down from above makes 7. */

export const GUIDE_TARGET = 7

const fairy = (id: number, value: number): Piece => ({ id, kind: 'fairy', value })

export interface GuideStep {
  dir: Direction
  /** A piece that appears once the step before this one is done. */
  adds?: { cell: number; piece: Piece }
}

export const GUIDE_START: Cells = Array.from({ length: CELL_COUNT }, (_, cell) =>
  cell === 13 ? fairy(1, 3) : cell === 15 ? fairy(2, 2) : null,
)

export const GUIDE_STEPS: GuideStep[] = [
  { dir: 'right' },
  { dir: 'right' },
  { dir: 'down', adds: { cell: 11, piece: fairy(3, 2) } },
]
