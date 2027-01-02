import { giftOf, placesAfter, toolsAfter } from './gifts'
import { fits, wayOf, type Place, type Tool, type Way } from './tools'

export type Random = () => number

export const ROUNDS_PER_TRIP = 3
/** As many fit side by side on a phone. */
export const MAX_PLACES = 2

export interface Setting {
  /** From left to right: one or two. */
  places: readonly Place[]
  shelf: readonly Tool[]
}

export interface Round extends Setting {
  /** What took the cat across so far. It stays behind, and their number is where she stands. */
  used: readonly Tool[]
  /** Slips in the whole round, which tell how hard it was. */
  slips: number
  /** And those at the place where she stands, for the help. */
  here: number
  /** How often she had to go back to the first place. */
  returns: number
}

const FRESH = { used: [], slips: 0, here: 0, returns: 0 }

/** The tools that are still on the shelf. */
export const leftOf = ({ shelf, used }: Pick<Round, 'shelf' | 'used'>): Tool[] => shelf.filter((tool) => !used.includes(tool))

/** Whether the places from here on can all be crossed with these tools, each used once. */
function passable(places: readonly Place[], tools: readonly Tool[]): boolean {
  const [place, ...rest] = places
  if (!place) return true
  return tools.some((tool) => fits(tool, place) && passable(rest, tools.filter((other) => other !== tool)))
}

const ahead = ({ places, used }: Pick<Round, 'places' | 'used'>) => places.slice(used.length)

/** Nothing that is left takes the cat all the way. */
export const isStuck = (round: Round): boolean => !passable(ahead(round), leftOf(round))

/** The choices that lead all the way home from here. */
export function goodChoices(round: Round): Tool[] {
  const [place, ...rest] = ahead(round)
  const left = leftOf(round)
  return left.filter((tool) => fits(tool, place) && passable(rest, left.filter((other) => other !== tool)))
}

const HELP_AFTER = 2

/** After two slips at one place. The first time she has to go back, the child gets to wonder
 * why; from the second time on, help comes at once. */
export const needsHelp = ({ used, here, returns }: Round): boolean => here + (used.length === 0 ? returns : 0) >= HELP_AFTER

/** A round in which a tool that works here has to be kept for the place behind. */
export function isSaving({ places, shelf }: Setting): boolean {
  if (places.length < 2) return false
  const good = goodChoices({ places, shelf, ...FRESH })
  return good.length > 0 && shelf.some((tool) => fits(tool, places[0]) && !good.includes(tool))
}

interface Plan {
  places: 1 | 2
  tools: number
  saving: boolean
}

/** By level (docs/functional-design.md 3.7). */
const PLANS: readonly Plan[] = [
  { places: 1, tools: 2, saving: false },
  { places: 1, tools: 3, saving: false },
  { places: 2, tools: 3, saving: false },
  { places: 2, tools: 3, saving: true },
  { places: 2, tools: 4, saving: true },
]
/** Now and then nothing needs to be saved, or "always keep the one that fits both" would do. */
const PLAIN_ONE_IN = 4
/** How much likelier a round is that can show a way not yet in the album. */
const NEW_WAY_WEIGHT = 3

function choose<T>(items: readonly T[], count: number): T[][] {
  if (count === 0) return [[]]
  return items.flatMap((item, i) => choose(items.slice(i + 1), count - 1).map((rest) => [item, ...rest]))
}

/** Every setting of this kind: there is a way home, and at least one tool is of no use. */
export function settingsFor(plan: Plan, places: readonly Place[], tools: readonly Tool[]): Setting[] {
  const routes = plan.places === 1 ? places.map((place) => [place]) : places.flatMap((a) => places.filter((b) => b !== a).map((b) => [a, b]))
  return routes.flatMap((route) =>
    choose(tools, plan.tools)
      .filter((shelf) => {
        const good = shelf.filter((tool) => fits(tool, route[0]))
        // At each place something must fail, or any touch would do.
        if (!passable(route, shelf) || route.some((place) => shelf.every((tool) => fits(tool, place)))) return false
        if (plan.places === 1) return good.length <= Math.max(1, plan.tools - 1)
        return isSaving({ places: route, shelf }) === plan.saving
      })
      .map((shelf) => ({ places: route, shelf })),
  )
}

/** The very first trip is always the same: every tool is seen where it helps and where not. */
const FIRST_TRIP: readonly Setting[] = [
  { places: ['river'], shelf: ['stairs', 'boat'] },
  { places: ['cliff'], shelf: ['stairs', 'boat'] },
  { places: ['rain'], shelf: ['stairs', 'umbrella'] },
]

export interface Wanted {
  level: number
  trips: number
  step: number
  album: readonly Way[]
  last: readonly Place[]
}

function shuffled<T>(items: readonly T[], random: Random): T[] {
  const rest = [...items]
  return items.map(() => rest.splice(Math.floor(random() * rest.length), 1)[0])
}

function pick<T>(items: readonly T[], weight: (item: T) => number, random: Random): T {
  let at = random() * items.reduce((sum, item) => sum + weight(item), 0)
  return items.find((item) => (at -= weight(item)) < 0) ?? items[items.length - 1]
}

/** The first round of a trip is a little easier, to warm up. */
export const levelOf = (level: number, step: number): number => Math.max(0, level - (step === 0 ? 1 : 0))

export function makeRound({ level, trips, step, album, last }: Wanted, random: Random): Round {
  if (trips === 0 && FIRST_TRIP[step]) return { ...FIRST_TRIP[step], ...FRESH }

  const places = placesAfter(trips)
  const tools = toolsAfter(trips)
  const gift = step === 0 ? giftOf(trips) : null
  const isNew = (place: Place, tool: Tool) => fits(tool, place) && !album.includes(wayOf(place, tool))
  const same = (route: readonly Place[]) => route.length === last.length && route.every((place, i) => place === last[i])
  const calm = random() < 1 / PLAIN_ONE_IN

  // A new tool is first met at a single place.
  for (let at = gift ? Math.min(levelOf(level, step), 1) : levelOf(level, step); at >= 0; at--) {
    const plan = PLANS[at]
    const all = settingsFor({ ...plan, saving: plan.saving && !calm }, places, tools).filter(({ places: route, shelf }) => {
      if (gift) return shelf.includes(gift) && fits(gift, route[0])
      if (same(route)) return false
      // Balloons cross everything: alone at one place they would leave nothing to think about.
      return route.length > 1 || !shelf.includes('balloon') || isNew(route[0], 'balloon')
    })
    if (all.length === 0) continue
    const found = pick(all, ({ places: route, shelf }) => (route.some((place) => shelf.some((tool) => isNew(place, tool))) ? NEW_WAY_WEIGHT : 1), random)
    return { places: found.places, shelf: shuffled(found.shelf, random), ...FRESH }
  }
  throw new Error('No round fits')
}
