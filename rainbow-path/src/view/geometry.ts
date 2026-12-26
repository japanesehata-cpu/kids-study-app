import { DOWN, LEFT, RIGHT, UP, opposite, type Side, type Size, type Step } from '../rules/road'
import type { Way } from '../rules/round'

/* Places on the stage, in cells, from the top left corner of the board. */
export interface Spot { x: number; y: number }

/** Room for the unicorn above the board and for the castle below, in cells. */
export const ABOVE = 1
export const BELOW = 1.35

export const stagePlace = ({ cols, rows }: Size, { x, y }: Spot) => ({
  left: `${(x / cols) * 100}%`,
  top: `${((y + ABOVE) / (rows + ABOVE + BELOW)) * 100}%`,
})

const OFFSET: Record<Side, Spot> = { [UP]: { x: 0, y: -0.5 }, [RIGHT]: { x: 0.5, y: 0 }, [DOWN]: { x: 0, y: 0.5 }, [LEFT]: { x: -0.5, y: 0 } }

export const middleOf = ({ cols }: Size, cell: number): Spot => ({ x: (cell % cols) + 0.5, y: Math.floor(cell / cols) + 0.5 })
export const startSpot = (from: number): Spot => ({ x: from + 0.5, y: -0.08 })
export const gateSpot = ({ rows }: Size, to: number): Spot => ({ x: to + 0.5, y: rows + 1.12 })

/** Where the unicorn's feet go: the edge of each cell, its middle, and the edge again. */
export function wayPoints(size: Size, { gate, steps, reached }: Way): Spot[] {
  const points = [startSpot(gate.from)]
  steps.forEach(({ cell, into, out }, i) => {
    const { x, y } = middleOf(size, cell)
    const [a, b] = [OFFSET[into], OFFSET[out]]
    // A curve does not pass through the middle of its cell but nearer to the corner.
    const bend = opposite(into) === out ? 0 : 1 - Math.SQRT1_2
    points.push({ x: x + (a.x + b.x) * bend, y: y + (a.y + b.y) * bend })
    // At the end of the road it stops just before the edge.
    const far = i === steps.length - 1 && !reached ? 0.7 : 1
    points.push({ x: x + b.x * far, y: y + b.y * far })
  })
  return points
}

/** Which way it looks at each point: 1 to the right, -1 to the left. */
export function facings(points: Spot[]): number[] {
  let facing = 1
  return points.map((point, i) => {
    const dx = i === 0 ? 0 : point.x - points[i - 1].x
    if (Math.abs(dx) > 0.05) facing = Math.sign(dx)
    return facing
  })
}

export type PieceShape = 'straight' | 'curve' | 'end'

/** How a drawn cell looks: the last one just ends. */
export function pieceOf({ into, out }: Step, last: boolean): { shape: PieceShape; turn: number } {
  if (last) return { shape: 'end', turn: into }
  if ((into + 2) % 4 === out) return { shape: 'straight', turn: into }
  const first: Side = (into + 1) % 4 === out ? into : out
  return { shape: 'curve', turn: first }
}
