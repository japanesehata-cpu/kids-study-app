import { DISH_SIZE, DROPS, MIXES, colorOf, dropsOf, mixOf, sizeOf, type Color, type Drop, type Mix } from './colors'
import { countSolutions, countSplits, countTraps, plus, type Wanted } from './splits'

export type Random = () => number

export const PARTS = ['ribbon', 'sleeves', 'skirt'] as const
export type Part = (typeof PARTS)[number]

/** Only the parts that are to be dyed. */
export type Wish = Partial<Record<Part, Wanted>>
export type Dishes = Record<Part, Drop[]>

/** `fix`: everything is in, but two drops changed places. `surprise`: one part takes what is
 * left over. `own`: no wishes at all. */
export type Kind = 'order' | 'fix' | 'surprise' | 'own'

export interface Order {
  kind: Kind
  wish: Wish
  shelf: Mix
  /** In the order in which they went in. */
  dishes: Dishes
}

const NONE: Mix = [0, 0, 0, 0]
export const noDishes = (): Dishes => ({ ribbon: [], sleeves: [], skirt: [] })
export const partsOf = (wish: Wish): Part[] => PARTS.filter((part) => wish[part] !== undefined)
export const wantedOf = (wish: Wish): Wanted[] => partsOf(wish).map((part) => wish[part]!)

export const MAX_LEVEL = 4

interface Plan {
  parts: 2 | 3
  drops: readonly number[]
  /** So many of its colors at least have to be mixed. */
  mixed: number
  /** How often a mix that is right for one part may take away what another one needs. */
  traps: 'never' | 'any' | 'half'
}

/** By level (docs/functional-design.md 3.6). Level 0 is the very first dress. */
const PLANS: readonly Plan[] = [
  { parts: 2, drops: [4], mixed: 1, traps: 'never' },
  { parts: 2, drops: [5, 6], mixed: 1, traps: 'any' },
  { parts: 3, drops: [6, 7], mixed: 2, traps: 'any' },
  { parts: 3, drops: [8, 9], mixed: 2, traps: 'half' },
]

const FIRST: Order = { kind: 'order', wish: { skirt: 'pink' }, shelf: [1, 0, 0, 1], dishes: noDishes() }

/** In case luck runs out. None of them needs yellow. */
export const SPARES: readonly Order[] = [
  { kind: 'order', wish: { ribbon: 'blue', skirt: 'blossom' }, shelf: [1, 1, 0, 2], dishes: noDishes() },
  { kind: 'order', wish: { ribbon: 'purple', skirt: 'rose' }, shelf: [3, 1, 0, 1], dishes: noDishes() },
  { kind: 'order', wish: { ribbon: 'pink', sleeves: 'purple', skirt: 'aqua' }, shelf: [2, 2, 0, 2], dishes: noDishes() },
  { kind: 'order', wish: { ribbon: 'red', sleeves: 'mist', skirt: 'sky' }, shelf: [2, 3, 0, 4], dishes: noDishes() },
]

const PURE: readonly Wanted[] = ['red', 'blue', 'yellow', 'white']
/** By chance alone, no more than one way in five may come out right. */
const LUCK = 1 / 5
const TRIES = 600
/** How much rarer a dress is that shows nothing new. */
const KNOWN_ONE_IN = 3

/** Whether a dress keeps to what its level promises. */
export function isFair(level: number, { wish, shelf }: Pick<Order, 'wish' | 'shelf'>): boolean {
  const plan = PLANS[level - 1]
  const wanted = wantedOf(wish)
  const colors = wanted.filter((color) => color !== '?')
  if (wanted.length !== plan.parts || !plan.drops.includes(sizeOf(shelf))) return false
  if (new Set(colors).size < colors.length || colors.includes('white')) return false
  // The part left open counts as mixed: what comes of it has to be seen first.
  if (wanted.filter((color) => !PURE.includes(color)).length < plan.mixed) return false
  const count = countSolutions(shelf, wanted)
  if (count === 0 || count > countSplits(shelf, wanted.length) * LUCK) return false
  const { good, bad } = countTraps(shelf, wanted)
  return plan.traps === 'any' || (plan.traps === 'never' ? bad === 0 : bad >= good)
}

const pick = <T>(items: readonly T[], random: Random): T => items[Math.min(items.length - 1, Math.floor(random() * items.length))]
function shuffled<T>(items: readonly T[], random: Random): T[] {
  const rest = [...items]
  return items.map(() => rest.splice(Math.min(rest.length - 1, Math.floor(random() * rest.length)), 1)[0])
}

/** So many numbers from 1 to DISH_SIZE that make this sum. */
function sizes(total: number, count: number, random: Random): number[] {
  if (count === 1) return [total]
  const least = Math.max(1, total - (count - 1) * DISH_SIZE)
  const most = Math.min(DISH_SIZE, total - (count - 1))
  const size = least + Math.min(most - least, Math.floor(random() * (most - least + 1)))
  return [size, ...sizes(total - size, count - 1, random)]
}

function chooseParts(count: number, last: Wish, random: Random): Part[] {
  const before = partsOf(last).join()
  const choices = count === PARTS.length ? [[...PARTS]] : PARTS.map((left) => PARTS.filter((part) => part !== left)).filter((parts) => parts.join() !== before)
  return pick(choices, random)
}

/** One drop of one part against one of another, so that both look wrong. */
function swapped(answer: Dishes, wish: Wish, random: Random): Dishes | null {
  const parts = partsOf(wish)
  const ways = parts.flatMap((a, i) => parts.slice(i + 1).flatMap((b) => DROPS.flatMap((x) => DROPS.map((y) => ({ a, b, x, y })))))
    .filter(({ a, b, x, y }) => x !== y && answer[a].includes(x) && answer[b].includes(y))
    .map(({ a, b, x, y }) => {
      const exchange = (drops: Drop[], out: Drop, into: Drop) => drops.map((drop, i) => (i === drops.indexOf(out) ? into : drop))
      return { ...answer, [a]: exchange(answer[a], x, y), [b]: exchange(answer[b], y, x) } as Dishes
    })
    .filter((dishes) => parts.filter((part) => colorOf(mixOf(dishes[part])) !== wish[part]).length === 2)
  return ways.length > 0 ? pick(ways, random) : null
}

export interface Wanting {
  level: number
  kind: Exclude<Kind, 'own'>
  /** Whether there is a yellow bottle already. */
  yellow: boolean
  /** The dress before. */
  last: Wish
  /** The colors in the book. */
  known: readonly Color[]
}

const sameColors = (a: Wish, b: Wish) => [...wantedOf(a)].sort().join() === [...wantedOf(b)].sort().join()

export function makeOrder({ level, kind, yellow, last, known }: Wanting, random: Random): Order {
  if (level === 0) return structuredClone(FIRST)
  const plan = PLANS[level - 1]
  const pool = MIXES.filter((mix) => yellow || mix[2] === 0)
  for (let i = 0; i < TRIES; i++) {
    const parts = chooseParts(plan.parts, last, random)
    const answer = sizes(pick(plan.drops, random), parts.length, random).map((size) => pick(pool.filter((mix) => sizeOf(mix) === size), random))
    const shelf = answer.reduce(plus, NONE)
    const wish: Wish = Object.fromEntries(parts.map((part, k) => [part, colorOf(answer[k])]))
    if (kind === 'surprise') wish[pick(parts, random)] = '?'
    if (sameColors(wish, last) || !isFair(level, { wish, shelf })) continue
    const isNews = wantedOf(wish).some((color) => color !== '?' && !known.includes(color))
    if (!isNews && random() >= 1 / KNOWN_ONE_IN) continue
    if (kind !== 'fix') return { kind, wish, shelf, dishes: noDishes() }
    const dishes = swapped({ ...noDishes(), ...Object.fromEntries(parts.map((part, k) => [part, shuffled(dropsOf(answer[k]), random)])) }, wish, random)
    if (dishes) return { kind, wish, shelf: NONE, dishes }
  }
  return structuredClone(SPARES[level - 1])
}

/** Nine drops to share out as one likes, and at least one of every bottle. */
export const OWN_DROPS = 9
const MOST_OF_ONE = 4

export function makeOwn(yellow: boolean, random: Random): Order {
  const kinds = DROPS.filter((drop) => yellow || drop !== 'yellow')
  const drops: Drop[] = [...kinds]
  while (drops.length < OWN_DROPS) drops.push(pick(kinds.filter((kind) => drops.filter((drop) => drop === kind).length < MOST_OF_ONE), random))
  return { kind: 'own', wish: { ribbon: '?', sleeves: '?', skirt: '?' }, shelf: mixOf(drops), dishes: noDishes() }
}

/** The parts that are not as they were wished for. */
export const wrongParts = ({ wish, dishes }: Pick<Order, 'wish' | 'dishes'>): Part[] =>
  partsOf(wish).filter((part) => dishes[part].length === 0 || (wish[part] !== '?' && colorOf(mixOf(dishes[part])) !== wish[part]))
