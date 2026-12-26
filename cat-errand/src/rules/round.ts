import { kindAfter, planAfter, type Kind, type Plan } from './level'
import { below, shuffled, type Random } from './random'
import { RIGHT, SIDES, neighbour, orderOf, sameCard, walkOf, type Card, type Field, type Ring, type Walk } from './walk'

export interface Round extends Field {
  kind: Kind
  hand: Card[]
  /** Which card of the hand lies in each place of the row. */
  slots: (number | null)[]
  ring: Ring | null
  /** How the row was filled at the start, when it is to be put right. */
  given: number[] | null
  /** Walks that did not arrive. */
  tries: number
}

export const cardsOf = ({ hand, slots }: Pick<Round, 'hand' | 'slots'>): (Card | null)[] => slots.map((i) => (i === null ? null : hand[i]))

export interface Run extends Walk {
  arrived: boolean
  /** The first walk of the round. */
  first: boolean
}

export function runOf(round: Round): Run {
  const walk = walkOf(round, cardsOf(round), round.ring)
  return { ...walk, arrived: walk.end === 'arrived', first: round.tries === 0 }
}

/** Every way to lay `places` of `n` cards in a row. */
export function rowsOf(n: number, places: number): number[][] {
  if (places === 0) return [[]]
  return rowsOf(n, places - 1).flatMap((row) => Array.from({ length: n }, (_, i) => i).filter((i) => !row.includes(i)).map((i) => [...row, i]))
}

type Table = Field & Pick<Round, 'hand' | 'ring'> & { slots: readonly unknown[] }
const arrives = (table: Table, row: readonly (number | null)[]) => walkOf(table, row.map((i) => (i === null ? null : table.hand[i])), table.ring).end === 'arrived'

export const rightRows = (table: Table): number[][] => rowsOf(table.hand.length, table.slots.length).filter((row) => arrives(table, row))

/** The touch that brings the row nearer to one that arrives: a card in the row to take out, or
 * one of the hand to put in. null when there is nothing to put right. */
export type Hint = { slot: number } | { card: number }

export function hintOf(round: Round): Hint | null {
  const fits = (i: number | null, wanted: number) => i !== null && sameCard(round.hand[i], round.hand[wanted])
  const likeness = (row: number[]) => row.filter((wanted, place) => fits(round.slots[place], wanted)).length
  const best = rightRows(round).reduce<number[] | null>((found, row) => (found && likeness(found) >= likeness(row) ? found : row), null)
  if (!best) return null
  const wrong = round.slots.findIndex((i, place) => i !== null && !fits(i, best[place]))
  if (wrong >= 0) return { slot: wrong }
  const empty = round.slots.indexOf(null)
  if (empty < 0) return null
  return { card: round.hand.findIndex((card, i) => !round.slots.includes(i) && sameCard(card, round.hand[best[empty]])) }
}

/** The very first round, and what is left if nothing else can be made: straight on, twice. */
const simplest = (): Round => ({
  kind: 'plain', cols: 3, rows: 3, start: 3, goal: 5, items: [4], ponds: [], rocks: [],
  hand: [{ side: RIGHT, steps: 1 }, { side: RIGHT, steps: 1 }], slots: [null, null], ring: null, given: null, tries: 0,
})

/** Only a few in a hundred attempts fail to give a round within a hundred, so this is never reached. */
const ATTEMPTS_MAX = 20000

export function makeRound(rounds: number, random: Random): Round {
  if (rounds === 0) return simplest()
  const [kind, plan] = [kindAfter(rounds), planAfter(rounds)]
  for (let i = 0; i < ATTEMPTS_MAX; i++) {
    const round = attempt(kind, plan, random)
    if (round) return round
  }
  return simplest()
}

function attempt(kind: Kind, plan: Plan, random: Random): Round | null {
  const { cols, rows, slots: places } = plan
  const cells = cols * rows
  const anyCard = (jump: boolean): Card => {
    const side = SIDES[below(SIDES.length, random)]
    return jump ? { side, steps: 2, jump: true } : { side, steps: 1 + below(plan.steps, random) }
  }
  const leaps = shuffled(Array.from({ length: places }, (_, i) => i), random).slice(0, plan.jumps)
  const answer = Array.from({ length: places }, (_, i) => anyCard(leaps.includes(i)))
  const ring = plan.ring && { ...plan.ring, from: below(places - plan.ring.size + 1, random) }
  const start = below(cells, random)

  // The way over an empty field tells where the friend and the things can be.
  const way = [start]
  const over: number[] = []
  for (const place of orderOf(places, ring)) {
    const { side, steps, jump } = answer[place]
    for (let count = 1; count <= steps; count++) {
      const at = neighbour({ cols, rows }, jump && count === 2 ? over[over.length - 1] : way[way.length - 1], side)
      if (at === null || way.includes(at) || over.includes(at)) return null
      if (jump && count === 1) over.push(at)
      else way.push(at)
    }
  }
  const between = way.slice(1, -1)
  const free = shuffled(Array.from({ length: cells }, (_, i) => i).filter((i) => !way.includes(i) && !over.includes(i)), random)
  if (between.length < plan.items || free.length < plan.ponds + plan.rocks) return null

  const hand = [...answer]
  while (hand.length < plan.hand) {
    const card = anyCard(plan.jumps > 0 && random() < 0.3)
    if (!hand.some((other) => sameCard(other, card))) hand.push(card)
  }
  const wet = over.filter(() => random() < 0.7)
  const table = {
    cols, rows, start, goal: way[way.length - 1], ring,
    items: shuffled(between, random).slice(0, plan.items),
    ponds: [...wet, ...free.slice(0, plan.ponds)],
    rocks: [...over.filter((cell) => !wet.includes(cell)), ...free.slice(plan.ponds, plan.ponds + plan.rocks)],
    hand: shuffled(hand, random),
    slots: Array.from({ length: places }, () => null),
  }
  if (!isGoodTable(table, plan)) return null
  if (kind !== 'fix') return { ...table, kind, given: null, tries: 0 }
  const given = spoiled(table, random)
  return given && { ...table, kind, slots: given, given, tries: 0 }
}

/** Not to be solved by chance, nor with a place left empty, nor without the jumps. */
export function isGoodTable(table: Table, plan: Plan): boolean {
  const { hand, slots } = table
  const right = rightRows(table)
  if (right.length === 0 || right.length > rowsOf(hand.length, slots.length).length * plan.chance) return false
  if (plan.jumps > 0 && right.some((row) => !row.some((i) => hand[i].jump))) return false
  return !rowsOf(hand.length, slots.length - 1).some((row) => slots.some((_, gap) => arrives(table, [...row.slice(0, gap), null, ...row.slice(gap)])))
}

/** A row that arrives, with one card changed for another of the hand so that it does not. */
function spoiled(table: Table, random: Random): number[] | null {
  const right = rightRows(table)
  const row = right[below(right.length, random)]
  const rest = table.hand.map((_, i) => i).filter((i) => !row.includes(i))
  const changed = row.flatMap((_, place) => rest.map((i) => row.map((old, at) => (at === place ? i : old))))
  return shuffled(changed, random).find((other) => !arrives(table, other)) ?? null
}
