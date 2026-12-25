import type { Order } from './orders'
import { countOf, totalOf, treatsIn, type Counts, type Treat } from './treats'

export interface Table {
  /** The second one is only there for twins. */
  plates: [Treat[], Treat[]]
  /** What the twins have not shared out yet. */
  pile: number
  /** Which twin got the last one. */
  last: 0 | 1
}

export const EMPTY_TABLE: Table = { plates: [[], []], pile: 0, last: 0 }
export const setTable = (order: Order): Table => ({ ...EMPTY_TABLE, pile: order.kind === 'twins' ? totalOf(order.wants) : 0 })

export interface Verdict {
  /** exact: nothing missing and nothing too much. more: nobody eats while something is too
   * much. fewer: the guest eats and goes on wanting. look: nobody eats, they look at what
   * does not match. */
  kind: 'exact' | 'more' | 'fewer' | 'empty' | 'look'
  /** Places on the plate of what is too much, or was not asked for. */
  spare: number[]
  remaining: Counts
  /** What to look at, and how many of them. */
  sway?: { place: 'neighbour' | 'pile' | 'plate0' | 'plate1'; count: number }
}

export const isServed = ({ kind }: Verdict) => kind === 'exact'

export function judge(order: Order, { plates, pile }: Table): Verdict {
  const { wants } = order
  const nothing = { spare: [], remaining: wants }

  if (order.kind === 'twins') {
    if (pile > 0) return { ...nothing, kind: 'look', sway: { place: 'pile', count: pile } }
    const [a, b] = plates.map((p) => p.length)
    if (a !== b) return { ...nothing, kind: 'look', sway: { place: a > b ? 'plate0' : 'plate1', count: Math.max(a, b) } }
    return { kind: 'exact', spare: [], remaining: {} }
  }

  const [plate] = plates
  // What was put down last is what is too much.
  const spare = plate.flatMap((treat, i) => (countOf(plate.slice(0, i), treat) >= (wants[treat] ?? 0) ? [i] : []))
  if (spare.length > 0) return { ...nothing, kind: 'more', spare }

  const remaining: Counts = {}
  for (const treat of treatsIn(wants)) {
    const missing = (wants[treat] ?? 0) - countOf(plate, treat)
    if (missing > 0) remaining[treat] = missing
  }
  if (totalOf(remaining) === 0) return { kind: 'exact', spare, remaining }
  // A copycat keeps its plate: eaten up, it could no longer be compared with the other one.
  if (order.kind === 'copycat') return { ...nothing, kind: 'look', sway: { place: 'neighbour', count: totalOf(remaining) } }
  if (plate.length === 0) return { ...nothing, kind: 'empty' }
  return { kind: 'fewer', spare, remaining }
}
