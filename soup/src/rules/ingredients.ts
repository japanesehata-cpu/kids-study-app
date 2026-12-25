/** What an animal likes best: the first thing in the pot, which calls it. */
export type Treat =
  | 'carrot' | 'egg' | 'honey' | 'fish' | 'bone' | 'acorn'
  | 'ice' | 'yarn' | 'meat' | 'moon' | 'candy' | 'flame'
export type Shelf = 'color' | 'pattern' | 'accessory'
export type ColorId = 'strawberry' | 'drop' | 'lemon' | 'grape'
export type PatternId = 'star' | 'flower' | 'bubble' | 'rainbow'
export type AccessoryId = 'crown' | 'ribbon' | 'wings' | 'shoes'
/** The second and the third thing, which dress the animal. */
export type Finery = ColorId | PatternId | AccessoryId
export type Ingredient = Treat | Finery

export const COLORS: ColorId[] = ['strawberry', 'drop', 'lemon', 'grape']
export const PATTERNS: PatternId[] = ['star', 'flower', 'bubble', 'rainbow']
export const ACCESSORIES: AccessoryId[] = ['crown', 'ribbon', 'wings', 'shoes']

export const SHELF_ORDER: Shelf[] = ['color', 'pattern', 'accessory']
export const SHELVES: Record<Shelf, Finery[]> = { color: COLORS, pattern: PATTERNS, accessory: ACCESSORIES }
/** In rows of their own, so that nothing changes its place when more is added. */
export const TREAT_ROWS: Treat[][] = [
  ['carrot', 'egg', 'ice', 'moon'],
  ['honey', 'fish', 'yarn', 'candy'],
  ['bone', 'acorn', 'meat', 'flame'],
]

export const TREATS: Treat[] = TREAT_ROWS.flat()
export const FINERY: Finery[] = SHELF_ORDER.flatMap((shelf) => SHELVES[shelf])
export const INGREDIENTS: Ingredient[] = [...TREATS, ...FINERY]

export const isTreat = (ingredient: Ingredient): ingredient is Treat => TREATS.includes(ingredient as Treat)
export const isFinery = (ingredient: Ingredient): ingredient is Finery => !isTreat(ingredient)

export const POT_SIZE = 3

/** One treat, and then only finery. */
export const fits = (pot: Ingredient[], next: Ingredient): boolean => pot.length < POT_SIZE && isTreat(next) === (pot.length === 0)

/** docs/functional-design.md 3.7: a three-year-old is lost in front of twelve things. */
const UNLOCKS: { friends: number; adds: Ingredient[] }[] = [
  { friends: 0, adds: ['carrot', 'egg', 'honey', 'fish', 'bone', 'acorn', 'strawberry', 'drop', 'star', 'flower', 'crown', 'ribbon'] },
  { friends: 5, adds: ['ice', 'yarn', 'meat', 'lemon', 'bubble', 'wings'] },
  { friends: 12, adds: ['moon', 'candy', 'flame', 'grape', 'rainbow', 'shoes'] },
]

export function availableIngredients(totalFriends: number): Ingredient[] {
  const open = UNLOCKS.filter((u) => totalFriends >= u.friends).flatMap((u) => u.adds)
  return INGREDIENTS.filter((i) => open.includes(i))
}

export function shelfOf(finery: Finery): Shelf {
  return SHELF_ORDER.find((shelf) => SHELVES[shelf].includes(finery))!
}
