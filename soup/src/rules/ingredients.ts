export type Shelf = 'color' | 'pattern' | 'accessory'
export type ColorId = 'strawberry' | 'drop' | 'lemon' | 'grape'
export type PatternId = 'star' | 'flower' | 'bubble' | 'rainbow'
export type AccessoryId = 'crown' | 'ribbon' | 'wings' | 'shoes'
export type Ingredient = ColorId | PatternId | AccessoryId

export const COLORS: ColorId[] = ['strawberry', 'drop', 'lemon', 'grape']
export const PATTERNS: PatternId[] = ['star', 'flower', 'bubble', 'rainbow']
export const ACCESSORIES: AccessoryId[] = ['crown', 'ribbon', 'wings', 'shoes']

export const SHELF_ORDER: Shelf[] = ['color', 'pattern', 'accessory']
export const SHELVES: Record<Shelf, Ingredient[]> = { color: COLORS, pattern: PATTERNS, accessory: ACCESSORIES }
export const INGREDIENTS: Ingredient[] = SHELF_ORDER.flatMap((shelf) => SHELVES[shelf])

export const POT_SIZE = 3

/** docs/functional-design.md 3.18: a three-year-old is lost in front of twelve things. */
const UNLOCKS: { friends: number; adds: Ingredient[] }[] = [
  { friends: 0, adds: ['strawberry', 'drop', 'star', 'flower', 'crown', 'ribbon'] },
  { friends: 5, adds: ['lemon', 'bubble', 'wings'] },
  { friends: 12, adds: ['grape', 'rainbow', 'shoes'] },
]

export function availableIngredients(totalFriends: number): Ingredient[] {
  const open = UNLOCKS.filter((u) => totalFriends >= u.friends).flatMap((u) => u.adds)
  return INGREDIENTS.filter((i) => open.includes(i))
}

export function shelfOf(ingredient: Ingredient): Shelf {
  return SHELF_ORDER.find((shelf) => SHELVES[shelf].includes(ingredient))!
}
