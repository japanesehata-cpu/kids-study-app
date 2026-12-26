import { ANIMALS, SPECIALS, seatOf, type Friend, type Species } from '../rules/friends'
import { INGREDIENTS, POT_SIZE, availableIngredients, fits, isFinery, isTreat, shelfOf, type Ingredient } from '../rules/ingredients'
import type { Wish } from '../rules/wish'
import { readJson, removeKey, writeJson } from '../lib/storage'

export const SAVE_KEY = 'magic-soup:save:v1'

export interface Save {
  /** 1: friends of one species could be many, in rooms without seats. */
  version: 2
  pot: Ingredient[]
  /** One of each species; who came last is the last. */
  friends: Friend[]
  totalFriends: number
  /** What the child finds on the shelves; new ingredients join it with the next soup. */
  shelf: Ingredient[]
  wish: Wish | null
  soupsSinceWish: number
  guideDone: boolean
}

export function emptySave(): Save {
  return { version: 2, pot: [], friends: [], totalFriends: 0, shelf: availableIngredients(0), wish: null, soupsSinceWish: 0, guideDone: false }
}

export function writeSave(save: Save): void {
  writeJson(SAVE_KEY, save)
}

/** Forgets everything but the sound setting: the next visit is like the very first. */
export function eraseSave(): void {
  removeKey(SAVE_KEY)
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null
const isCount = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0
const isIngredient = (v: unknown): v is Ingredient => INGREDIENTS.includes(v as Ingredient)
const isSpecies = (v: unknown): v is Species => [...ANIMALS, ...SPECIALS].includes(v as Species)
const isPart = (v: unknown): v is number => typeof v === 'number' && v >= 0 && v <= 1

function readFriend(raw: unknown): Friend[] {
  if (!isRecord(raw) || !isSpecies(raw.species) || !Array.isArray(raw.ingredients)) return []
  if (raw.ingredients.length !== POT_SIZE || !raw.ingredients.every(isIngredient)) return []
  return [{ species: raw.species, ingredients: raw.ingredients, x: isPart(raw.x) ? raw.x : 0.5, y: isPart(raw.y) ? raw.y : 0.5 }]
}

function readWish(raw: unknown, shelf: Ingredient[]): Wish | null {
  if (!isRecord(raw) || !Array.isArray(raw.wanted) || raw.wanted.length === 0) return null
  // A wish for something that is not on the shelf, or for two different things of one shelf, could
  // never have been made here; one without a treat or without finery is from before customers.
  if (!raw.wanted.every((i) => shelf.includes(i))) return null
  // Once, a wish could be for a single piece of finery, which no soup can be made of.
  const [treat, loved, other = loved] = raw.wanted as Ingredient[]
  if (raw.wanted.length > POT_SIZE || !isTreat(treat) || !loved || !isFinery(loved) || !isFinery(other)) return null
  if (loved !== other && shelfOf(loved) === shelfOf(other)) return null
  return { wanted: [treat, loved, other], misses: isCount(raw.misses) ? raw.misses : 0 }
}

/** Reads the save piece by piece: a damaged part goes back to its initial state without
 * taking the rest (above all, the friends) with it. */
export function loadSave(): Save {
  const save = emptySave()
  const raw = readJson(SAVE_KEY)
  if (!isRecord(raw)) return save
  const friends = Array.isArray(raw.friends) ? raw.friends.flatMap(readFriend) : []
  // Of several, the newest stays.
  save.friends = friends.filter((f, i) => friends.findLastIndex((other) => other.species === f.species) === i)
  if (raw.version !== 2) save.friends = save.friends.map((f) => ({ ...f, ...seatOf(f.species) }))
  save.totalFriends = Math.max(isCount(raw.totalFriends) ? raw.totalFriends : 0, friends.length)
  const available = availableIngredients(save.totalFriends)
  const shelf = Array.isArray(raw.shelf) ? available.filter((i) => (raw.shelf as unknown[]).includes(i)) : []
  // Saves from before there was a shelf, or from before there were treats, have all of them at once.
  save.shelf = available.filter((i) => shelf.includes(i) || !shelf.some(isTreat(i) ? isTreat : isFinery))
  if (Array.isArray(raw.pot)) {
    save.pot = raw.pot.filter((i) => save.shelf.includes(i)).reduce<Ingredient[]>((pot, i) => (fits(pot, i) ? [...pot, i] : pot), [])
  }
  save.wish = readWish(raw.wish, save.shelf)
  if (isCount(raw.soupsSinceWish)) save.soupsSinceWish = raw.soupsSinceWish
  save.guideDone = raw.guideDone === true
  return save
}
