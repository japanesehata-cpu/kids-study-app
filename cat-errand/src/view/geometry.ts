import { LEFT, offsetOf } from '../rules/walk'
import type { Field, Step } from '../rules/walk'

/* Places in the field, in cells, from its top left corner. Everything stands on its feet. */
export interface Spot { x: number; y: number }
type Size = Pick<Field, 'cols' | 'rows'>

/** How far above the lower edge of a cell the feet are. */
const FEET = 0.13

export const standSpot = ({ cols }: Size, cell: number): Spot => ({ x: (cell % cols) + 0.5, y: Math.floor(cell / cols) + 1 - FEET })
export const fieldPlace = ({ cols, rows }: Size, { x, y }: Spot) => ({ left: `${(x / cols) * 100}%`, top: `${(y / rows) * 100}%` })

/** Where the kitten is at the end of a step: not quite where it wanted, if something is in the way. */
export function landing(size: Size, { side, from, to, fate, jump }: Step): Spot {
  const [dx, dy] = offsetOf(side)
  const [a, wanted] = [standSpot(size, from), to === null ? null : standSpot(size, to)]
  if (fate === 'on' || fate === 'pond') return wanted!
  if (fate === 'rock' && jump) return { x: wanted!.x - dx * 0.6, y: wanted!.y - dy * 0.6 }
  return { x: a.x + dx * 0.42, y: a.y + dy * 0.42 }
}

/** The two stand side by side when they meet, a little towards the middle at the edge of the
 * field, so that both stay in sight. How far each one moves aside: the kitten, the friend. */
export function meeting({ cols }: Size, goal: number): [number, number] {
  const inwards = goal % cols === 0 ? 0.17 : goal % cols === cols - 1 ? -0.17 : 0
  return [inwards - 0.31, inwards + 0.31]
}

export const facingOf = (step: Step | undefined): 1 | -1 => (step?.side === LEFT ? -1 : 1)

/** Once around the whole field, and back. */
export function flightOf({ cols, rows }: Size, from: Spot): Spot[] {
  const [left, right, top, bottom] = [cols * 0.14, cols * 0.86, rows * 0.24, rows * 0.94]
  const middle = cols / 2
  return [
    from, { x: right, y: bottom }, { x: right, y: rows / 2 }, { x: right - 0.2, y: top + 0.3 }, { x: middle, y: top },
    { x: left + 0.2, y: top + 0.3 }, { x: left, y: rows / 2 }, { x: left + 0.3, y: bottom }, { x: middle, y: rows * 0.9 }, from,
  ]
}

/** Which way it looks at each point: 1 to the right, -1 to the left. */
export function facings(points: Spot[]): number[] {
  let facing = 1
  return points.map((point, i) => {
    const next = points[i + 1] ?? point
    if (Math.abs(next.x - point.x) > 0.05) facing = Math.sign(next.x - point.x)
    return facing
  })
}
