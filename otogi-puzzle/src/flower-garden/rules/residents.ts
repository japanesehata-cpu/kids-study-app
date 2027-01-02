/** Who moves into the garden, in the order they come (docs/functional-design.md 3.12). */
export const RESIDENTS = [
  'rabbit', 'bird', 'kitten', 'squirrel', 'fawn', 'unicorn',
  'strawberryFairy', 'puppy', 'flowerFairy', 'chick',
  'bear', 'shoemaker', 'lion', 'grapeWitch',
  'bubbleFairy', 'penguin', 'sunFairy', 'sheep',
  'owl', 'starWizard', 'dragon', 'angel',
] as const
export type ResidentId = (typeof RESIDENTS)[number]

/** The places they live in, each opening when the first of them comes. */
export const PLACES = ['garden', 'arch', 'orchard', 'spring', 'stars'] as const
export type PlaceId = (typeof PLACES)[number]
const IN_GARDEN = 6
const IN_OTHERS = 4

/** All points ever earned at which the first six come, closer together at the beginning. */
const FIRST_AT = [100, 250, 450, 700, 950, 1200]
const EVERY = 250

/** The points at which this one comes, counting from 0. */
export const arrivesAt = (index: number): number =>
  index < FIRST_AT.length ? FIRST_AT[index] : FIRST_AT[FIRST_AT.length - 1] + (index - FIRST_AT.length + 1) * EVERY

export function residentCount(points: number): number {
  let count = 0
  while (count < RESIDENTS.length && points >= arrivesAt(count)) count++
  return count
}

export const placeOf = (index: number): number => (index < IN_GARDEN ? 0 : 1 + Math.floor((index - IN_GARDEN) / IN_OTHERS))

/** Indexes of everybody who belongs to this place, whether they have come or not. */
export const residentsOf = (place: number): number[] => RESIDENTS.flatMap((_, i) => (placeOf(i) === place ? [i] : []))

/** How far the next one is: points earned since the last one came, of those it takes. Null when
 * everybody is there. */
export function towardsNext(points: number): { index: number; have: number; need: number } | null {
  const index = residentCount(points)
  if (index >= RESIDENTS.length) return null
  const from = index > 0 ? arrivesAt(index - 1) : 0
  return { index, have: points - from, need: arrivesAt(index) - from }
}
