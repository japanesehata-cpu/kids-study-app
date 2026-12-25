import { ACCESSORIES, COLORS, PATTERNS, POT_SIZE, type AccessoryId, type ColorId, type Ingredient, type PatternId } from './ingredients'

export interface Amount<T> {
  id: T
  /** 1–3: the more of it went in, the larger it is drawn. */
  amount: number
}

/** Colour, pattern and accessories of a friend. Who it is (friends.ts) is not part of it. */
export interface Look {
  body: ColorId | null
  /** Ears, arms, feet and tail. */
  limbs: ColorId | null
  belly: ColorId | null
  /** The body's colour went in more than once. */
  deep: boolean
  patterns: Amount<PatternId>[]
  accessories: Amount<AccessoryId>[]
  /** Three of one ingredient, which was possible before there were treats. */
  sparkle: boolean
}

function amounts<T extends Ingredient>(ids: T[], soup: Ingredient[]): Amount<T>[] {
  return ids.map((id) => ({ id, amount: soup.filter((i) => i === id).length })).filter((a) => a.amount > 0)
}

export function lookOf(soup: Ingredient[]): Look {
  // The sort is stable, so equal amounts stay in shelf order and the order of adding never matters.
  const colors = amounts(COLORS, soup).sort((a, b) => b.amount - a.amount)
  const body = colors[0]?.id ?? null
  return {
    body,
    limbs: colors[1]?.id ?? body,
    belly: colors[2]?.id ?? null,
    deep: (colors[0]?.amount ?? 0) > 1,
    patterns: amounts(PATTERNS, soup),
    accessories: amounts(ACCESSORIES, soup),
    sparkle: soup.length === POT_SIZE && new Set(soup).size === 1,
  }
}
