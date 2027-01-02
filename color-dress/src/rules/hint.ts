import { mixOf, sizeOf, type Drop, DROPS } from './colors'
import { partsOf, wantedOf, type Order, type Part } from './orders'
import { minus, plus, solutions } from './splits'

/** The one thing to touch next. */
export type Touch = { on: 'part'; part: Part } | { on: 'bottle'; drop: Drop } | { on: 'dish'; part: Part; index: number }

/** Leads from wherever things stand to the nearest right way. Only the drops of the part that
 * is chosen can be seen, so sometimes that part has to be touched first. */
export function nextTouch({ wish, shelf, dishes }: Pick<Order, 'wish' | 'shelf' | 'dishes'>, chosen: Part): Touch | null {
  const parts = partsOf(wish)
  const now = parts.map((part) => mixOf(dishes[part]))
  const all = now.reduce(plus, shelf)
  let best: { toTake: number; answer: ReturnType<typeof mixOf>[] } | null = null
  for (const answer of solutions(all, wantedOf(wish))) {
    const toTake = now.reduce((sum, mix, i) => sum + minus(mix, answer[i]).filter((n) => n > 0).reduce((a, b) => a + b, 0), 0)
    if (!best || toTake < best.toTake) best = { toTake, answer }
  }
  if (!best) return null
  const { answer } = best
  // Where there already is a choice, stay with the part that is open.
  const order = [...parts.keys()].sort((a, b) => Number(parts[b] === chosen) - Number(parts[a] === chosen))
  for (const i of order) {
    const extra = minus(now[i], answer[i]).findIndex((n) => n > 0)
    if (extra < 0) continue
    return parts[i] === chosen ? { on: 'dish', part: chosen, index: dishes[chosen].lastIndexOf(DROPS[extra]) } : { on: 'part', part: parts[i] }
  }
  for (const i of order) {
    const lacking = minus(answer[i], now[i])
    if (sizeOf(lacking) === 0) continue
    return parts[i] === chosen ? { on: 'bottle', drop: DROPS[lacking.findIndex((n) => n > 0)] } : { on: 'part', part: parts[i] }
  }
  return null
}
