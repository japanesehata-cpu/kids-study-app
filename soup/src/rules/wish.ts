import { SHELF_ORDER, shelfOf, type Ingredient } from './ingredients'
import { CALLS, pick, speciesOf, type Animal, type Random, type Species } from './friends'

/** docs/functional-design.md 3.6. Not together with the new ingredients at five friends. */
export const WISH_FROM_FRIENDS = 7
export const SOUPS_BETWEEN_WISHES = 2
export const GRANTS_PER_LEVEL = 2
export const WISH_LEVELS = [1, 2, 3] as const
export type WishLevel = (typeof WISH_LEVELS)[number]

export interface Wish {
  /** The first calls the animal; one ingredient per shelf at most. */
  wanted: Ingredient[]
  /** Soups made without granting it. */
  misses: number
}

export const animalOf = (wish: Wish): Animal => CALLS[wish.wanted[0]].animal

/** `callers`: what has already brought its animal; at least one. `known`: what the child has
 * used before. Both only as far as it is still on the shelf. */
export function makeWish(level: WishLevel, callers: Ingredient[], known: Ingredient[], last: Species | undefined, random: Random): Wish {
  const others = callers.filter((i) => CALLS[i].animal !== last)
  const first = pick(others.length > 0 ? others : callers, random)
  const shelves = SHELF_ORDER.filter((shelf) => shelf !== shelfOf(first) && known.some((i) => shelfOf(i) === shelf))
  while (shelves.length > level - 1) shelves.splice(shelves.indexOf(pick(shelves, random)), 1)
  return { wanted: [first, ...shelves.map((shelf) => pick(known.filter((i) => shelfOf(i) === shelf), random))], misses: 0 }
}

export function isGranted(wish: Wish, soup: Ingredient[]): boolean {
  return speciesOf(soup) === animalOf(wish) && wish.wanted.every((i) => soup.includes(i))
}

/** What to sway on the shelf: nothing at first, then the ingredient that calls the animal, and
 * later the others as well. A soup that began with something else can no longer grant the wish. */
export function cluesFor(wish: Wish | null, pot: Ingredient[]): Ingredient[] {
  if (!wish || wish.misses === 0) return []
  if (pot.length === 0) return [wish.wanted[0]]
  if (wish.misses === 1 || pot[0] !== wish.wanted[0]) return []
  return wish.wanted.filter((i) => !pot.includes(i))
}
