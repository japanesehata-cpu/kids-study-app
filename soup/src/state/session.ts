import { moveIn, pickSpecies, type Friend, type Random } from '../rules/friends'
import { POT_SIZE, availableIngredients, type Ingredient } from '../rules/ingredients'
import { GRANTS_PER_LEVEL, SOUPS_BETWEEN_WISHES, WISH_FROM_FRIENDS, isGranted, makeWish, type Wish, type WishLevel } from '../rules/wish'
import type { Save } from './save'

/** What came out of the pot, for the screen to show. */
export interface Served {
  friend: Friend
  /** The wish that was open while cooking. */
  wish: Wish | null
  granted: boolean
  /** Ingredients that join the shelves from the next soup on. */
  unlocked: Ingredient[]
}

/** Call before every soup: it is when a new wish may appear. */
export function startSoup(save: Save, random: Random): Save {
  if (save.wish || save.totalFriends < WISH_FROM_FRIENDS || save.soupsSinceWish < SOUPS_BETWEEN_WISHES) return save
  const wish = makeWish(save.wishLevel, availableIngredients(save.totalFriends), save.friends.at(-1)?.species, random)
  return { ...save, wish }
}

export function addIngredient(save: Save, ingredient: Ingredient): Save {
  if (save.pot.length >= POT_SIZE) return save
  return { ...save, pot: [...save.pot, ingredient] }
}

export function serve(save: Save, random: Random): { save: Save; served: Served } | null {
  if (save.pot.length < POT_SIZE) return null
  const { wish, pot } = save
  const species = wish?.species ?? pickSpecies(save.friends.at(-1)?.species, random)
  const friends = moveIn(save.friends, species, pot)
  const totalFriends = save.totalFriends + 1
  const before = availableIngredients(save.totalFriends)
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

  return {
    save: next,
    served: { friend: friends.at(-1)!, wish, granted, unlocked: availableIngredients(totalFriends).filter((i) => !before.includes(i)) },
  }
}

export function placeFriend(save: Save, index: number, x: number, y: number): Save {
  const clamp = (v: number) => Math.min(1, Math.max(0, v))
  return { ...save, friends: save.friends.map((f, i) => (i === index ? { ...f, x: clamp(x), y: clamp(y) } : f)) }
}
