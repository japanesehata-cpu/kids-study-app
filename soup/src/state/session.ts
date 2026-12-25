import { guestsOf, isSpecial, moveIn, type Animal, type Friend, type Random, type Soup } from '../rules/friends'
import { POT_SIZE, availableIngredients, fits, isFinery, isTreat, type Ingredient } from '../rules/ingredients'
import { GRANTS_PER_LEVEL, SOUPS_BETWEEN_WISHES, WISH_FROM_FRIENDS, isGranted, makeWish, type Wish, type WishLevel } from '../rules/wish'
import type { Save } from './save'

/** What came out of the pot, for the screen to show. */
export interface Served {
  /** The animal, and the special friend who may have come along. */
  friends: Friend[]
  /** The wish that was open while cooking. */
  wish: Wish | null
  granted: boolean
}

/** Call whenever the child comes to an unserved pot: it is when new ingredients reach the
 * shelf and when a new wish may appear. */
export function startSoup(save: Save, random: Random): Save {
  const shelf = availableIngredients(save.totalFriends)
  const stocked = shelf.length > save.shelf.length ? { ...save, shelf } : save
  if (save.wish || save.totalFriends < WISH_FROM_FRIENDS || save.soupsSinceWish < SOUPS_BETWEEN_WISHES) return stocked
  const callers = shelf.filter(isTreat).filter((i) => save.friends.some((f) => f.ingredients[0] === i))
  if (callers.length === 0) return stocked
  const known = shelf.filter(isFinery).filter((i) => save.friends.some((f) => f.ingredients.includes(i)))
  const last = save.friends.map((f) => f.species).filter((s): s is Animal => !isSpecial(s)).at(-1)
  return { ...stocked, wish: makeWish(save.wishLevel, callers, known, last, random) }
}

export function addIngredient(save: Save, ingredient: Ingredient): Save {
  if (!fits(save.pot, ingredient)) return save
  return { ...save, pot: [...save.pot, ingredient] }
}

export function serve(save: Save): { save: Save; served: Served } | null {
  if (save.pot.length < POT_SIZE) return null
  const { wish, pot } = save
  const guests = guestsOf(pot as Soup)
  const friends = guests.reduce((all, species) => moveIn(all, species, pot), save.friends)
  const totalFriends = save.totalFriends + guests.length
  const next: Save = { ...save, pot: [], friends, totalFriends, guideDone: true }

  const granted = wish !== null && isGranted(wish, pot)
  if (granted) {
    const levelUp = save.granted + 1 >= GRANTS_PER_LEVEL && save.wishLevel < 3
    next.wish = null
    next.soupsSinceWish = 0
    next.wishLevel = levelUp ? ((save.wishLevel + 1) as WishLevel) : save.wishLevel
    next.granted = levelUp ? 0 : save.granted + 1
  } else if (wish) {
    next.wish = { ...wish, misses: wish.misses + 1 }
  } else {
    next.soupsSinceWish = save.soupsSinceWish + 1
  }

  return { save: next, served: { friends: friends.slice(-guests.length), wish, granted } }
}

export function placeFriend(save: Save, index: number, x: number, y: number): Save {
  const clamp = (v: number) => Math.min(1, Math.max(0, v))
  return { ...save, friends: save.friends.map((f, i) => (i === index ? { ...f, x: clamp(x), y: clamp(y) } : f)) }
}
