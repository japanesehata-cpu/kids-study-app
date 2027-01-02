import { MIXES, colorOf, type Color, type Mix } from './colors'

/** What is asked for: a color, or '?' for whatever is left over. */
export type Wanted = Color | '?'

export const plus = (a: Mix, b: Mix): Mix => [a[0] + b[0], a[1] + b[1], a[2] + b[2], a[3] + b[3]]
export const minus = (a: Mix, b: Mix): Mix => [a[0] - b[0], a[1] - b[1], a[2] - b[2], a[3] - b[3]]
/** Whether `b` is there to be taken out of `a`. */
export const holds = (a: Mix, b: Mix): boolean => a[0] >= b[0] && a[1] >= b[1] && a[2] >= b[2] && a[3] >= b[3]
export const isNone = (mix: Mix): boolean => mix.every((n) => n === 0)

const RECIPES = new Map<Wanted, Mix[]>([['?', [...MIXES]]])
for (const mix of MIXES) {
  const color = colorOf(mix)
  RECIPES.set(color, [...(RECIPES.get(color) ?? []), mix])
}
/** Every mix that makes this color. */
export const recipesOf = (wanted: Wanted): readonly Mix[] => RECIPES.get(wanted) ?? []

/** Every way to use up all the drops so that each part gets what is wanted for it. */
export function solutions(drops: Mix, wanted: readonly Wanted[]): Mix[][] {
  const [first, ...rest] = wanted
  if (!first) return isNone(drops) ? [[]] : []
  return recipesOf(first).filter((mix) => holds(drops, mix)).flatMap((mix) => solutions(minus(drops, mix), rest).map((others) => [mix, ...others]))
}

const counted = new Map<string, number>()
function remember(key: string, count: () => number): number {
  const known = counted.get(key)
  if (known !== undefined) return known
  // Only so that it cannot grow for hours.
  if (counted.size > 20000) counted.clear()
  const n = count()
  counted.set(key, n)
  return n
}

/** How many of them there are, without making them. */
export function countSolutions(drops: Mix, wanted: readonly Wanted[]): number {
  const [first, ...rest] = wanted
  if (!first) return isNone(drops) ? 1 : 0
  return remember(`${drops}|${wanted}`, () => recipesOf(first).reduce((sum, mix) => (holds(drops, mix) ? sum + countSolutions(minus(drops, mix), rest) : sum), 0))
}

/** How many ways there are to share out the drops at all. */
export const countSplits = (drops: Mix, parts: number): number => countSolutions(drops, Array<Wanted>(parts).fill('?'))

/** Of all the mixes that make the right color at one part: how many leave the others what they
 * need, and how many do not. */
export function countTraps(drops: Mix, wanted: readonly Wanted[]): { good: number; bad: number } {
  let good = 0
  let bad = 0
  wanted.forEach((color, i) => {
    if (color === '?') return
    const others = wanted.filter((_, k) => k !== i)
    for (const mix of recipesOf(color)) {
      if (!holds(drops, mix)) continue
      if (countSolutions(minus(drops, mix), others) > 0) good++
      else bad++
    }
  })
  return { good, bad }
}
