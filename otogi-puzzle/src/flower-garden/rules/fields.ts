import type { FieldId, Rng, Twist } from './types'

/* Every difficulty number of the game lives here. Change docs/functional-design.md 3.7
 * first — the figures there come from simulated play. */

export const SIZE = 4
export const CELL_COUNT = SIZE * SIZE
export const RESCUE_PICKS = 2

/** The chance that a newcomer is a twist rather than a fairy, whatever the number of twists. */
export const TWIST_CHANCE = 0.15
/** Of each twist, on the board at once. */
export const MAX_PER_TWIST = 2
export const TWIST_VALUES: Record<Twist, number[]> = { caterpillar: [1, 2, 3], rainbow: [2], sleeper: [1] }
/** Subtraction stays within single digits (docs/product-requirements.md 3). */
export const MOST_PETALS_EATEN_FROM = 9

export interface FieldSpec {
  targets: number[]
  startFairies: number
  /** How often a one-petal fairy arrives compared with each other number. Ones merge with
   * nearly anything, so plenty of them lets a child finish without looking. */
  oneWeight: number
}

export const FIELD_ORDER: FieldId[] = ['first', 'ten', 'caterpillar', 'various']

export const FIELDS: Record<FieldId, FieldSpec> = {
  first: { targets: [7], startFairies: 5, oneWeight: 1 },
  ten: { targets: [10], startFairies: 5, oneWeight: 0.5 },
  caterpillar: { targets: [10], startFairies: 5, oneWeight: 0.5 },
  various: { targets: [11, 12, 13, 14, 15, 16, 17, 18], startFairies: 5, oneWeight: 0.5 },
}

/** The most petals a newly arriving fairy can have. */
export function maxPetals(field: FieldId, target: number): number {
  if (field === 'first') return 6
  if (field === 'ten') return 7
  if (field === 'caterpillar') return 8
  return target <= 12 ? 8 : 9
}

/** How many petals the next fairy brings: 1 by the field's weight, the rest equally often. */
export function drawPetals(field: FieldId, target: number, rng: Rng): number {
  const { oneWeight } = FIELDS[field]
  const roll = rng() * (oneWeight + maxPetals(field, target) - 1)
  return roll < oneWeight ? 1 : 2 + Math.floor(roll - oneWeight)
}

/** Flowers needed to finish the field. */
export function flowerGoal(field: FieldId): number {
  return field === 'ten' || field === 'caterpillar' ? 10 : 8
}

/** The field after this one; the last repeats with a new magic number. */
export function fieldAfter(field: FieldId): FieldId {
  return FIELD_ORDER[Math.min(FIELD_ORDER.indexOf(field) + 1, FIELD_ORDER.length - 1)]
}

/** The magic numbers a field can have with these twists. Doubling never makes an odd number,
 * so with a rainbow butterfly around only even ones let it open a flower. */
export function targetsFor(field: FieldId, twists: Twist[]): number[] {
  const all = FIELDS[field].targets
  return twists.includes('rainbow') ? all.filter((t) => t % 2 === 0) : all
}

export function pickTarget(field: FieldId, twists: Twist[], previous: number | null, rng: Rng): number {
  const all = targetsFor(field, twists)
  const choices = all.length > 1 ? all.filter((t) => t !== previous) : all
  return choices[Math.floor(rng() * choices.length)]
}

/** What the last field brings, time after time: first each twist alone, then two at once. */
const SINGLES: Twist[][] = [['caterpillar'], ['rainbow'], ['sleeper']]
const PAIRS: Twist[][] = [
  ['caterpillar', 'rainbow'],
  ['rainbow', 'sleeper'],
  ['sleeper', 'caterpillar'],
]
export const TWIST_SETS = [...SINGLES, ...PAIRS]

/** `previous` is what the last field brought the time before; empty the first time. */
export function pickTwists(field: FieldId, previous: Twist[], rng: Rng): Twist[] {
  if (field === 'caterpillar') return ['caterpillar']
  if (field !== 'various') return []
  if (previous.length < 2) {
    const next = SINGLES[SINGLES.findIndex(([twist]) => twist === previous[0]) + 1]
    if (next) return next
  }
  const choices = PAIRS.filter((pair) => !pair.every((twist) => previous.includes(twist)))
  return choices[Math.floor(rng() * choices.length)]
}
