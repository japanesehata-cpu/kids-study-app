import { SIZE } from '../rules/fields'
import type { Direction } from '../rules/types'

export const STEP: Record<Direction, { x: number; y: number }> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
}

export const column = (cell: number) => cell % SIZE
export const row = (cell: number) => Math.floor(cell / SIZE)
