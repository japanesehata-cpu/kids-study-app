import { ANIMALS, GUESTS, pick, pickGuest, type Guest, type Random } from './guests'
import { availableTreats, type Counts } from './treats'

/** ふつう、よくばり、まねっこ、ふたご (docs/functional-design.md 3.7). */
export const ORDER_KINDS = ['plain', 'greedy', 'copycat', 'twins'] as const
export type OrderKind = (typeof ORDER_KINDS)[number]

export interface Order {
  kind: OrderKind
  /** Twins are two; with a copycat, the second is the one it looks at. */
  guests: Guest[]
  /** Still wanted. For a copycat, what the neighbour has; for twins, what they share. */
  wants: Counts
  /** Wanted at first: how large the transformation gets. */
  asked: Counts
}

export const PARTY_SIZE = 3
/** Guests who came before each of the other kinds may. */
const KIND_FROM: [OrderKind, number][] = [['greedy', 6], ['copycat', 12], ['twins', 18]]

/** The second guest of every party is an unusual one, and the kinds take turns, so that
 * they never stop coming. A new kind has the first turn. */
function kindFor(welcomed: number, seat: number): OrderKind {
  const kinds = KIND_FROM.filter(([, from]) => welcomed >= from)
  if (seat !== 1 || kinds.length === 0) return 'plain'
  const newest = kinds.length - 1
  const parties = Math.floor((welcomed - kinds[newest][1]) / PARTY_SIZE)
  return kinds[newest - (parties % kinds.length)][0]
}

/** Half of the time the largest number allowed, which is the one being learned; never the
 * number of the guest before. */
function pickCount(min: number, max: number, last: number, random: Random): number {
  const others = Array.from({ length: max - min }, (_, i) => min + i).filter((n) => n !== last)
  if (max !== last && (others.length === 0 || random() < 0.5)) return max
  return others.length > 0 ? pick(others, random) : max
}

interface Situation {
  welcomed: number
  /** How many are at this party already. */
  seat: number
  max: number
  lastCount: number
  recent: Guest[]
}

export function makeOrder({ welcomed, seat, max, lastCount, recent }: Situation, random: Random): Order {
  const kind = kindFor(welcomed, seat)
  const guest = pickGuest(kind === 'twins' ? ANIMALS : GUESTS, recent, random)
  const treats = availableTreats(welcomed)
  const treat = pick(treats, random)
  const order = (guests: Guest[], wants: Counts): Order => ({ kind, guests, wants, asked: wants })

  // The very first one shows how it works.
  if (welcomed === 0) return order([guest], { strawberry: 1 })
  switch (kind) {
    case 'greedy': {
      const total = pickCount(2, max, lastCount, random)
      const first = 1 + Math.floor(random() * (total - 1))
      const other = pick(treats.filter((t) => t !== treat), random)
      return order([guest], { [treat]: first, [other]: total - first })
    }
    case 'copycat':
      return order([guest, pickGuest(GUESTS, [...recent, guest], random)], { [treat]: pickCount(1, max, lastCount, random) })
    case 'twins':
      return order([guest, guest], { [treat]: max >= 3 && random() < 0.6 ? 4 : 2 })
    default:
      return order([guest], { [treat]: pickCount(1, max, lastCount, random) })
  }
}
