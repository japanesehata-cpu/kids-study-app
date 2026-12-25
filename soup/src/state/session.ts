import { ANIMAL_OF, moveIn, type Friend, type Random, type Species } from '../rules/friends'
import { POT_SIZE, availableIngredients, fits, isTreat, type Ingredient } from '../rules/ingredients'
import { SOUPS_BETWEEN_WISHES, WISH_FROM_FRIENDS, customerOf, isGranted, makeWish, type Wish } from '../rules/wish'
import type { Save } from './save'

/** What came out of the pot, for the screen to show. */
export interface Served {
  friend: Friend
  /** The wish of the customer who was there while cooking. */
  wish: Wish | null
  granted: boolean
}

/** Call whenever the child comes to an unserved pot: it is when new ingredients reach the
 * shelf and when a customer may come, but never both at once. */
export function startSoup(save: Save, random: Random): Save {
  const shelf = availableIngredients(save.totalFriends)
  if (shelf.length > save.shelf.length) return { ...save, shelf }
  if (save.wish || save.totalFriends < WISH_FROM_FRIENDS || save.soupsSinceWish < SOUPS_BETWEEN_WISHES) return save
  const wish = makeWish(save.friends, shelf, random)
  return wish ? { ...save, wish } : save
}

export function addIngredient(save: Save, ingredient: Ingredient): Save {
  if (!fits(save.pot, ingredient)) return save
  return { ...save, pot: [...save.pot, ingredient] }
}

export function serve(save: Save): { save: Save; served: Served } | null {
  const { wish, pot } = save
  if (pot.length < POT_SIZE || !isTreat(pot[0])) return null
  let friends = moveIn(save.friends, ANIMAL_OF[pot[0]], pot)
  const friend = friends.at(-1)!
  const next: Save = { ...save, pot: [], totalFriends: save.totalFriends + 1, guideDone: true }

  const granted = wish !== null && isGranted(wish, pot)
  if (granted) {
    friends = moveIn(friends, customerOf(wish), pot)
    next.wish = null
    next.soupsSinceWish = 0
  } else if (wish) {
    next.wish = { ...wish, misses: wish.misses + 1 }
  } else {
    next.soupsSinceWish = save.soupsSinceWish + 1
  }

  return { save: { ...next, friends }, served: { friend, wish, granted } }
}

export function placeFriend(save: Save, species: Species, x: number, y: number): Save {
  const clamp = (v: number) => Math.min(1, Math.max(0, v))
  return { ...save, friends: save.friends.map((f) => (f.species === species ? { ...f, x: clamp(x), y: clamp(y) } : f)) }
}
