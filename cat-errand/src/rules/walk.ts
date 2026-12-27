/* How the kitten follows the cards (docs/functional-design.md 3.3). */

export const [UP, RIGHT, DOWN, LEFT] = [0, 1, 2, 3] as const
export type Side = 0 | 1 | 2 | 3
export const SIDES: readonly Side[] = [UP, RIGHT, DOWN, LEFT]

export interface Card {
  side: Side
  /** A jump is always two cells, over the one between. */
  steps: number
  jump?: true
}

/** Some neighbouring places of the row, used over again from the first to the last. */
export interface Ring {
  from: number
  size: number
  times: number
}

export interface Field {
  cols: number
  rows: number
  start: number
  /** Where the friend waits. */
  goal: number
  items: number[]
  ponds: number[]
  rocks: number[]
}

export const sameCard = (a: Card, b: Card): boolean => a.side === b.side && a.steps === b.steps && a.jump === b.jump

const OFFSET: Record<Side, [x: number, y: number]> = { [UP]: [0, -1], [RIGHT]: [1, 0], [DOWN]: [0, 1], [LEFT]: [-1, 0] }
export const offsetOf = (side: Side): [x: number, y: number] => OFFSET[side]

export function neighbour({ cols, rows }: Pick<Field, 'cols' | 'rows'>, cell: number, side: Side, by = 1): number | null {
  const x = (cell % cols) + OFFSET[side][0] * by
  const y = Math.floor(cell / cols) + OFFSET[side][1] * by
  return x < 0 || y < 0 || x >= cols || y >= rows ? null : y * cols + x
}

/** The places of the row in the order in which their cards are used. */
export function orderOf(places: number, ring: Ring | null): number[] {
  const all = Array.from({ length: places }, (_, i) => i)
  if (!ring) return all
  const inside = all.slice(ring.from, ring.from + ring.size)
  return [...all.slice(0, ring.from), ...Array.from({ length: ring.times }, () => inside).flat(), ...all.slice(ring.from + ring.size)]
}

export interface Step {
  /** The place in the row of the card it follows. */
  slot: number
  /** Which time round the ring; 0 outside of it. */
  lap: number
  side: Side
  jump: boolean
  /** 1 for the first cell of a card, and so on. */
  count: number
  from: number
  /** null: over the edge. */
  to: number | null
  fate: 'on' | 'pond' | 'rock' | 'edge'
  /** Picks up what lies there. */
  takes: boolean
}

/** missing: with the friend, but without everything the friend wants.
 * passed: with everything, but on past the friend. */
export type End = 'arrived' | 'pond' | 'rock' | 'edge' | 'lost' | 'missing' | 'passed'

export interface Walk {
  steps: Step[]
  end: End
}

/** How the walk goes. If it passes the friend and never comes back to stay, it ends with the card
 * that went too far: that is the one to put right, whatever the later ones do. */
export function walkOf(field: Field, cards: readonly (Card | null)[], ring: Ring | null): Walk {
  const steps: Step[] = []
  const taken = new Set<number>()
  let at = field.start
  let passed: number | null = null
  const has = () => taken.size === field.items.length
  const missed = (end: End): Walk => (passed === null ? { steps, end } : { steps: steps.slice(0, passed), end: 'passed' })
  for (const [i, slot] of orderOf(cards.length, ring).entries()) {
    const card = cards[slot]
    if (!card) continue
    const lap = ring && slot >= ring.from && slot < ring.from + ring.size ? Math.floor((i - ring.from) / ring.size) + 1 : 0
    const jump = card.jump === true
    let passes = false
    for (let count = 1; count <= (jump ? 1 : card.steps); count++) {
      const from = at
      const to = neighbour(field, from, card.side, jump ? 2 : 1)
      const fate = to === null ? 'edge' : field.ponds.includes(to) ? 'pond' : field.rocks.includes(to) ? 'rock' : 'on'
      const takes = to !== null && field.items.includes(to) && !taken.has(to)
      steps.push({ slot, lap, side: card.side, jump, count, from, to, fate, takes })
      if (to === null || fate !== 'on') return missed(fate as End)
      if (takes) taken.add(to)
      at = to
      if (has() && ((at === field.goal && count < card.steps && !jump) || (jump && neighbour(field, from, card.side) === field.goal))) passes = true
    }
    // Only at the end of a card: the child has to count, not just to pass by.
    if (at === field.goal && has()) return { steps, end: 'arrived' }
    if (passes) passed ??= steps.length
  }
  return missed(at === field.goal ? 'missing' : 'lost')
}
