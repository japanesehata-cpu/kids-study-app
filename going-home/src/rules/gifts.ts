import type { Place, Tool } from './tools'

/* Who comes home gets a tool (docs/functional-design.md 3.5). All of it follows from the number
 * of trips alone. */

const FIRST_TOOLS: readonly Tool[] = ['boat', 'stairs', 'umbrella']
const GIFTS: readonly Tool[] = ['slide', 'bridge', 'ring', 'sprout', 'balloon']
const FIRST_PLACES: readonly Place[] = ['river', 'cliff', 'rain']
const LATER_PLACES: readonly Place[] = ['drop', 'hole']

export const toolsAfter = (trips: number): Tool[] => [...FIRST_TOOLS, ...GIFTS.slice(0, trips)]
export const placesAfter = (trips: number): Place[] => [...FIRST_PLACES, ...LATER_PLACES.slice(0, trips)]

/** What the last of these trips brought, if anything. */
export const giftOf = (trips: number): Tool | null => GIFTS[trips - 1] ?? null

/** They come to play one by one, and stay. No kitten: that would be mistaken for the heroine. */
export const FRIENDS = ['chick', 'rabbit', 'puppy', 'bear', 'squirrel', 'penguin', 'sheep', 'owl', 'lion', 'unicorn', 'dragon'] as const
export type Friend = (typeof FRIENDS)[number]
export const friendsAfter = (trips: number): Friend[] => FRIENDS.slice(0, trips)
/** Who comes at the end of the last of these trips; once all have come, they take turns. */
export const visitorOf = (trips: number): Friend => FRIENDS[(trips - 1) % FRIENDS.length]

export const DAYTIMES = ['noon', 'evening', 'night'] as const
export type Daytime = (typeof DAYTIMES)[number]
export const daytimeOf = (trips: number): Daytime => DAYTIMES[trips % DAYTIMES.length]
