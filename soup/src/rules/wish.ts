import { SHELF_ORDER, shelfOf, type Finery, type Ingredient, type Treat } from './ingredients'
import { ANIMAL_OF, pick, type Animal, type Random } from './friends'

/** docs/functional-design.md 3.6. Not together with the new ingredients at five friends. */
export const WISH_FROM_FRIENDS = 7
export const SOUPS_BETWEEN_WISHES = 2
export const GRANTS_PER_LEVEL = 2
export const WISH_LEVELS = [1, 2, 3] as const
export type WishLevel = (typeof WISH_LEVELS)[number]

export interface Wish {
  /** The treat of the animal, and finery from different shelves. */
  wanted: [Treat, ...Finery[]]
  /** Soups made without granting it. */
  misses: number
}

export const animalOf = (wish: Wish): Animal => ANIMAL_OF[wish.wanted[0]]

/** `callers`: the treats that have already brought their animal; at least one. `known`: the finery
 * the child has used before. Both only as far as they are on the shelf. */
export function makeWish(level: WishLevel, callers: Treat[], known: Finery[], last: Animal | undefined, random: Random): Wish {
  const others = callers.filter((i) => ANIMAL_OF[i] !== last)
  const first = pick(others.length > 0 ? others : callers, random)
  const shelves = SHELF_ORDER.filter((shelf) => known.some((i) => shelfOf(i) === shelf))
  while (shelves.length > level - 1) shelves.splice(shelves.indexOf(pick(shelves, random)), 1)
  return { wanted: [first, ...shelves.map((shelf) => pick(known.filter((i) => shelfOf(i) === shelf), random))], misses: 0 }
}

export function isGranted(wish: Wish, soup: Ingredient[]): boolean {
  return wish.wanted.every((i) => soup.includes(i))
}

/** What to sway on the shelf: nothing at first, then the treat of the animal, and later the finery
 * as well. A soup that began with another treat can no longer grant the wish. */
export function cluesFor(wish: Wish | null, pot: Ingredient[]): Ingredient[] {
  if (!wish || wish.misses === 0) return []
  if (pot.length === 0) return [wish.wanted[0]]
  if (wish.misses === 1 || pot[0] !== wish.wanted[0]) return []
  return wish.wanted.filter((i) => !pot.includes(i))
}
