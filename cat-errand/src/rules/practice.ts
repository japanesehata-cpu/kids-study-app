/* The rounds that show how it is done (docs/functional-design.md 3.7): always the same, on a small
 * field, once for each kind. */
import type { Kind } from './level'
import type { Round } from './round'
import { DOWN, RIGHT, UP, type Card } from './walk'

const right: Card = { side: RIGHT, steps: 1 }
const up: Card = { side: UP, steps: 1 }
const down: Card = { side: DOWN, steps: 1 }
const base = { cols: 3, rows: 3, start: 3, rocks: [], ring: null, given: null, tries: 0, practice: true as const }

const PRACTICE: Record<Kind, () => Round> = {
  // Straight on, twice. The very first round of all.
  plain: () => ({ ...base, kind: 'plain', goal: 5, items: [4], ponds: [], slots: [null, null], hand: [right, right] }),
  // Over the pond, then up.
  jump: () => ({ ...base, kind: 'jump', goal: 2, items: [5], ponds: [4], slots: [null, null], hand: [{ side: RIGHT, steps: 2, jump: true }, up] }),
  // Up some stairs, whichever card comes first. The first time round ends in the middle, with the gift.
  ring: () => ({ ...base, kind: 'ring', start: 6, goal: 2, items: [4], ponds: [], slots: [null, null], hand: [right, up], ring: { from: 0, size: 2, times: 2 } }),
  // Straight on, twice, but for the second card, which leads into a pond.
  fix: () => ({ ...base, kind: 'fix', goal: 5, items: [4], ponds: [7], slots: [0, 1], given: [0, 1], hand: [right, down, right] }),
}

export const practiceOf = (kind: Kind): Round => PRACTICE[kind]()
