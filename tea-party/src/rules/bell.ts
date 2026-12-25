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
  /** exact: nothing missing and nothing left over. more: something for the birds. fewer: the
   * guest goes on wanting. look: nobody eats, they look at what does not match. */
  kind: 'exact' | 'more' | 'fewer' | 'empty' | 'look'
  eaten: Counts
  leftovers: Treat[]
  remaining: Counts
  /** What to look at, and how many of them. */
  sway?: { place: 'neighbour' | 'pile' | 'plate0' | 'plate1'; count: number }
}

export const isServed = ({ kind }: Verdict) => kind === 'exact' || kind === 'more'

export function judge(order: Order, { plates, pile }: Table): Verdict {
  const { wants } = order
  const nothing = { eaten: {}, leftovers: [], remaining: wants }

  if (order.kind === 'twins') {
    if (pile > 0) return { ...nothing, kind: 'look', sway: { place: 'pile', count: pile } }
    const [a, b] = plates.map((p) => p.length)
    if (a !== b) return { ...nothing, kind: 'look', sway: { place: a > b ? 'plate0' : 'plate1', count: Math.max(a, b) } }
    return { kind: 'exact', eaten: wants, leftovers: [], remaining: {} }
  }

  const [plate] = plates
  const eaten: Counts = {}
  const remaining: Counts = {}
  const leftovers = [...plate]
  for (const treat of treatsIn(wants)) {
    const wanted = wants[treat] ?? 0
    const taken = Math.min(wanted, countOf(plate, treat))
    if (taken > 0) eaten[treat] = taken
    if (wanted > taken) remaining[treat] = wanted - taken
    for (let i = 0; i < taken; i++) leftovers.splice(leftovers.indexOf(treat), 1)
  }
  if (totalOf(remaining) === 0) return { kind: leftovers.length > 0 ? 'more' : 'exact', eaten, leftovers, remaining }
  // A copycat keeps its plate: eaten up, it could no longer be compared with the other one.
  if (order.kind === 'copycat') return { ...nothing, leftovers, kind: 'look', sway: { place: 'neighbour', count: totalOf(remaining) } }
  if (plate.length === 0) return { ...nothing, kind: 'empty' }
  return { kind: 'fewer', eaten, leftovers, remaining }
}
