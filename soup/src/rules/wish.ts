import { SHELF_ORDER, shelfOf, type Ingredient } from './ingredients'
import { pick, pickSpecies, type Random, type Species } from './friends'

/** docs/functional-design.md 3.17. */
export const WISH_FROM_FRIENDS = 5
export const SOUPS_BETWEEN_WISHES = 2
export const GRANTS_PER_LEVEL = 2
export const WISH_LEVELS = [1, 2, 3] as const
export type WishLevel = (typeof WISH_LEVELS)[number]

export interface Wish {
  species: Species
  /** One ingredient per shelf at most. */
  wanted: Ingredient[]
  /** Soups made without granting it. */
  misses: number
}

export function makeWish(level: WishLevel, available: Ingredient[], last: Species | undefined, random: Random): Wish {
  const shelves = [...SHELF_ORDER]
  while (shelves.length > level) shelves.splice(shelves.indexOf(pick(shelves, random)), 1)
  return {
    species: pickSpecies(last, random),
    wanted: shelves.map((shelf) => pick(available.filter((i) => shelfOf(i) === shelf), random)),
    misses: 0,
  }
}

export function isGranted(wish: Wish, soup: Ingredient[]): boolean {
  return wish.wanted.every((i) => soup.includes(i))
}

/** What to sway on the shelf: nothing at first, then one missing ingredient, then all. */
export function cluesFor(wish: Wish | null, pot: Ingredient[]): Ingredient[] {
  if (!wish || wish.misses === 0) return []
  const missing = wish.wanted.filter((i) => !pot.includes(i))
  return wish.misses === 1 ? missing.slice(0, 1) : missing
}
