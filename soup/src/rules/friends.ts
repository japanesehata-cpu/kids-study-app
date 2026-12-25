import type { Ingredient } from './ingredients'

export type Species = 'rabbit' | 'kitten' | 'bear' | 'squirrel' | 'chick' | 'unicorn'
export const SPECIES: Species[] = ['rabbit', 'kitten', 'bear', 'squirrel', 'chick', 'unicorn']

export interface Friend {
  species: Species
  ingredients: Ingredient[]
  /** Where in the room, 0–1 from the top left. */
  x: number
  y: number
}

export const ROOM_SIZE = 5
export const FRIENDS_MAX = 300

/** Where newcomers stand until the child moves them. */
const SPOTS = [
  { x: 0.5, y: 0.5 },
  { x: 0.2, y: 0.36 },
  { x: 0.8, y: 0.36 },
  { x: 0.24, y: 0.78 },
  { x: 0.76, y: 0.78 },
]

export type Random = () => number

export function pick<T>(from: T[], random: Random): T {
  return from[Math.min(from.length - 1, Math.floor(random() * from.length))]
}

/** Never the same animal twice in a row. */
export function pickSpecies(last: Species | undefined, random: Random): Species {
  return pick(SPECIES.filter((s) => s !== last), random)
}

/** Once the castle is full, the oldest friends leave a whole room at a time, so that
 * everybody else stays together with the same roommates. */
export function moveIn(friends: Friend[], species: Species, ingredients: Ingredient[]): Friend[] {
  const kept = friends.length >= FRIENDS_MAX ? friends.slice(ROOM_SIZE) : friends
  return [...kept, { species, ingredients, ...SPOTS[kept.length % ROOM_SIZE] }]
}

export function roomCount(friends: Friend[]): number {
  return Math.max(1, Math.ceil(friends.length / ROOM_SIZE))
}
