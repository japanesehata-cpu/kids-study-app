import { FINERY, isFinery, isTreat, shelfOf, type Finery, type Ingredient, type Treat } from './ingredients'
import { ANIMAL_OF, SPECIAL_OF, isSpecial, pick, type Animal, type Friend, type Random, type Special } from './friends'

/** docs/functional-design.md 3.6 */
export const WISH_FROM_FRIENDS = 3
export const SOUPS_BETWEEN_WISHES = 1

export interface Wish {
  /** The treat of the animal, what the customer loves, and perhaps finery from another shelf. */
  wanted: [Treat, Finery, ...Finery[]]
  /** Soups made without granting it. */
  misses: number
}

export const animalOf = (wish: Wish): Animal => ANIMAL_OF[wish.wanted[0]]
export const customerOf = (wish: Wish): Special => SPECIAL_OF[wish.wanted[1]]

/** Customers who do not live in the castle yet come first; those who do want a little more.
 * Null when the child knows no treat yet. */
export function makeWish(friends: Friend[], shelf: Ingredient[], random: Random): Wish | null {
  const lives = (species: Friend['species']) => friends.some((f) => f.species === species)
  const lastOf = (kind: (f: Friend) => boolean) => friends.filter(kind).at(-1)?.species
  const lastAnimal = lastOf((f) => !isSpecial(f.species))
  const lastCustomer = lastOf((f) => isSpecial(f.species))

  const callers = shelf.filter(isTreat).filter((i) => friends.some((f) => f.ingredients[0] === i && f.species === ANIMAL_OF[i]))
  if (callers.length === 0) return null
  const treat = pick(orAll(callers, (i) => ANIMAL_OF[i] !== lastAnimal), random)

  const finery = FINERY.filter((i) => shelf.includes(i))
  const newcomers = finery.filter((i) => !lives(SPECIAL_OF[i]))
  if (newcomers.length > 0) return { wanted: [treat, pick(newcomers, random)], misses: 0 }
  const loved = pick(orAll(finery, (i) => SPECIAL_OF[i] !== lastCustomer), random)
  return { wanted: [treat, loved, pick(finery.filter((i) => shelfOf(i) !== shelfOf(loved)), random)], misses: 0 }
}

/** Those that pass, or everything when nothing does. */
function orAll<T>(from: T[], test: (one: T) => boolean): T[] {
  const some = from.filter(test)
  return some.length > 0 ? some : from
}

export function isGranted(wish: Wish, soup: Ingredient[]): boolean {
  return wish.wanted.every((i) => soup.includes(i))
}

/** The finery of the wish that is in the soup. */
export const matchedIn = (wish: Wish, soup: Ingredient[]): Finery[] => wish.wanted.filter(isFinery).filter((i) => soup.includes(i))

/** What to sway on the shelf: nothing at first, then the treat of the animal, and later the finery
 * as well. A soup that began with another treat can no longer grant the wish. */
export function cluesFor(wish: Wish | null, pot: Ingredient[]): Ingredient[] {
  if (!wish || wish.misses === 0) return []
  if (pot.length === 0) return [wish.wanted[0]]
  if (wish.misses === 1 || pot[0] !== wish.wanted[0]) return []
  return wish.wanted.filter((i) => !pot.includes(i))
}
