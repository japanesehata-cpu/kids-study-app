import { SIZE } from '../rules/fields'
import type { Direction } from '../rules/types'

export const STEP: Record<Direction, { x: number; y: number }> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
}

/** A phone on its side, laid out by sideways.css. */
const SIDEWAYS = '(orientation: landscape) and (max-height: 500px)'

/** Where ココ stands, in cells from the top left of the board: roughly right on every phone. */
export const cocoSpot = () => (window.matchMedia?.(SIDEWAYS).matches ? { x: SIZE + 0.7, y: SIZE - 1.3 } : { x: 0.2, y: SIZE + 1.1 })

export const column = (cell: number) => cell % SIZE
export const row = (cell: number) => Math.floor(cell / SIZE)
