import type { FieldId, Rng } from './types'

/* Every difficulty number of the game lives here. Change docs/functional-design.md 3.7
 * first — the figures there come from simulated play. */

export const SIZE = 4
export const CELL_COUNT = SIZE * SIZE
export const RESCUE_PICKS = 2
export const MAX_CATERPILLARS = 2
export const CATERPILLAR_BITES = [1, 2, 3]

export interface FieldSpec {
  targets: number[]
  startFairies: number
  /** How often a one-petal fairy arrives compared with each other number. Ones merge with
   * nearly anything, so plenty of them lets a child finish without looking. */
  oneWeight: number
  caterpillarChance: number
}

export const FIELD_ORDER: FieldId[] = ['first', 'ten', 'caterpillar', 'various']

export const FIELDS: Record<FieldId, FieldSpec> = {
  first: { targets: [7], startFairies: 5, oneWeight: 1, caterpillarChance: 0 },
  ten: { targets: [10], startFairies: 5, oneWeight: 0.5, caterpillarChance: 0 },
  caterpillar: { targets: [10], startFairies: 5, oneWeight: 0.5, caterpillarChance: 0.15 },
  various: { targets: [11, 12, 13, 14, 15, 16, 17, 18], startFairies: 5, oneWeight: 0.5, caterpillarChance: 0 },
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

export function pickTarget(field: FieldId, previous: number | null, rng: Rng): number {
  const all = FIELDS[field].targets
  const choices = all.length > 1 ? all.filter((t) => t !== previous) : all
  return choices[Math.floor(rng() * choices.length)]
}
