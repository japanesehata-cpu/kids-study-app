/* What comes when (docs/functional-design.md 3.6 and 3.7). Everything follows from the number
 * of finished rounds alone. */

export const KINDS = ['plain', 'jump', 'ring', 'fix'] as const
export type Kind = (typeof KINDS)[number]

export interface Plan {
  cols: number
  rows: number
  /** Places in the row. */
  slots: number
  hand: number
  /** The largest number on a card. */
  steps: number
  items: number
  /** Besides those that are jumped over. */
  ponds: number
  rocks: number
  jumps: number
  ring: { size: number; times: number } | null
  /** At most so many of all the ways to fill the row arrive. */
  chance: number
}

const base = { jumps: 0, ring: null, items: 1 }
const PLAIN: (Plan & { from: number })[] = [
  { ...base, from: 1, cols: 3, rows: 3, slots: 3, hand: 3, steps: 1, ponds: 1, rocks: 0, chance: 1 / 2 },
  { ...base, from: 2, cols: 3, rows: 3, slots: 3, hand: 4, steps: 1, ponds: 1, rocks: 1, chance: 1 / 5 },
  { ...base, from: 3, cols: 4, rows: 4, slots: 2, hand: 4, steps: 3, ponds: 2, rocks: 1, chance: 1 / 6 },
  { ...base, from: 7, cols: 4, rows: 4, slots: 3, hand: 5, steps: 3, ponds: 3, rocks: 2, chance: 1 / 10 },
  { ...base, from: 15, cols: 5, rows: 5, slots: 3, hand: 5, steps: 4, items: 2, ponds: 3, rocks: 3, chance: 1 / 10 },
  { ...base, from: 23, cols: 5, rows: 5, slots: 4, hand: 6, steps: 4, items: 2, ponds: 4, rocks: 3, chance: 1 / 20 },
]
const JUMP: Plan[] = [
  { ...base, cols: 4, rows: 4, slots: 2, hand: 4, steps: 3, jumps: 1, ponds: 1, rocks: 1, chance: 1 / 6 },
  { ...base, cols: 4, rows: 4, slots: 3, hand: 5, steps: 3, jumps: 1, ponds: 2, rocks: 1, chance: 1 / 10 },
  { ...base, cols: 5, rows: 5, slots: 4, hand: 6, steps: 4, items: 2, jumps: 2, ponds: 2, rocks: 3, chance: 1 / 20 },
]
const RING: Plan[] = [
  { ...base, cols: 4, rows: 4, slots: 2, hand: 4, steps: 2, ring: { size: 2, times: 2 }, ponds: 2, rocks: 1, chance: 1 / 6 },
  { ...base, cols: 4, rows: 4, slots: 3, hand: 5, steps: 2, ring: { size: 2, times: 2 }, ponds: 2, rocks: 2, chance: 1 / 10 },
  { ...base, cols: 5, rows: 5, slots: 3, hand: 5, steps: 2, items: 2, ring: { size: 2, times: 3 }, ponds: 3, rocks: 3, chance: 1 / 10 },
]

const SPECIAL_FROM = 4
const SPECIALS: readonly Kind[] = ['jump', 'ring', 'fix']
/** So many rounds of one kind before it gets harder. */
const PER_LEVEL = 2

export function kindAfter(rounds: number): Kind {
  const past = rounds - SPECIAL_FROM
  return past < 0 || past % 2 === 1 ? 'plain' : SPECIALS[(past / 2) % SPECIALS.length]
}

/** Rounds of the same kind before this one, for the kinds that come every other time. */
export const specialsBefore = (rounds: number): number => Math.max(0, Math.floor((rounds - SPECIAL_FROM) / 2 / SPECIALS.length))

/** For every round but the very first, which is always the same. */
export function planAfter(rounds: number): Plan {
  const kind = kindAfter(rounds)
  if (kind === 'jump' || kind === 'ring') {
    const plans = kind === 'jump' ? JUMP : RING
    return plans[Math.min(plans.length - 1, Math.floor(specialsBefore(rounds) / PER_LEVEL))]
  }
  return PLAIN.findLast(({ from }) => rounds >= from) ?? PLAIN[0]
}
