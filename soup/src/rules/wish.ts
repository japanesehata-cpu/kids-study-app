import { FINERY, SHELF_ORDER, isFinery, isTreat, shelfOf, type Ingredient, type Shelf } from './ingredients'
import { ANIMAL_OF, SPECIAL_OF, isSpecial, pick, type Animal, type Friend, type Random, type Soup, type Special } from './friends'

/** docs/functional-design.md 3.6 */
export const WISH_FROM_FRIENDS = 3
export const SOUPS_BETWEEN_WISHES = 1

export interface Wish {
  /** The soup that grants it: the treat of the animal, what the customer loves, and the same once
   * more or finery from another shelf. The picture of the wish is drawn from it, so that whoever
   * is asked for can come out of the pot, looking just like that. */
  wanted: Soup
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
  if (newcomers.length > 0) {
    const loved = pick(newcomers, random)
    return { wanted: [treat, loved, loved], misses: 0 }
  }
  const loved = pick(orAll(finery, (i) => SPECIAL_OF[i] !== lastCustomer), random)
  return { wanted: [treat, loved, pick(finery.filter((i) => shelfOf(i) !== shelfOf(loved)), random)], misses: 0 }
}

/** Those that pass, or everything when nothing does. */
function orAll<T>(from: T[], test: (one: T) => boolean): T[] {
  const some = from.filter(test)
  return some.length > 0 ? some : from
}

/** What is in the first and not in the second; of two alike, one may be left over. */
function without(from: Ingredient[], taken: Ingredient[]): Ingredient[] {
  const left = [...from]
  for (const one of taken) if (left.includes(one)) left.splice(left.indexOf(one), 1)
  return left
}

const isSame = (a: Ingredient[], b: Ingredient[]) => a.length === b.length && without(a, b).length === 0

/** Only the very friend of the picture will do: the order of the finery changes nothing, but
 * something else, or less of a colour, does. */
export const isGranted = (wish: Wish, soup: Ingredient[]): boolean => isSame(wish.wanted, soup)

/** The parts of the picture that the friend has just like that: a paler colour is not the same. */
export function matchedIn(wish: Wish, soup: Ingredient[]): Shelf[] {
  const on = (shelf: Shelf, all: Ingredient[]) => all.filter((i) => isFinery(i) && shelfOf(i) === shelf)
  return SHELF_ORDER.filter((shelf) => on(shelf, wish.wanted).length > 0 && isSame(on(shelf, wish.wanted), on(shelf, soup)))
}

/** What to sway on the shelf: nothing at first, then the treat of the animal, and later the finery
 * as well. A soup with anything else in it can no longer grant the wish. */
export function cluesFor(wish: Wish | null, pot: Ingredient[]): Ingredient[] {
  if (!wish || wish.misses === 0 || without(pot, wish.wanted).length > 0) return []
  if (pot.length === 0) return [wish.wanted[0]]
  return wish.misses === 1 ? [] : without(wish.wanted, pot)
}
