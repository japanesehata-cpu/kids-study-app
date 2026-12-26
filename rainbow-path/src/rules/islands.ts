/* What the islands get (docs/functional-design.md 3.6). Everything follows from the number of
 * finished rounds alone. */

export const ISLANDS = ['flower', 'spring', 'fruit', 'sunset', 'star'] as const
export type Island = (typeof ISLANDS)[number]

export const ANIMALS = ['rabbit', 'chick', 'kitten', 'penguin', 'puppy', 'bear', 'squirrel', 'sheep', 'lion', 'dragon', 'owl'] as const
export type Animal = (typeof ANIMALS)[number]
export const SPECIALS = [
  'flowerFairy', 'bubbleFairy', 'strawberryFairy', 'grapeWitch', 'sunFairy', 'smallPrincess', 'starWizard', 'angel', 'rainbowQueen',
] as const
export type Special = (typeof SPECIALS)[number]
export type Friend = Animal | Special
export const isSpecial = (friend: Friend): friend is Special => (SPECIALS as readonly Friend[]).includes(friend)

export const HOMES: Record<Island, readonly Friend[]> = {
  flower: ['rabbit', 'chick', 'flowerFairy', 'kitten'],
  spring: ['penguin', 'puppy', 'bubbleFairy', 'bear'],
  fruit: ['squirrel', 'strawberryFairy', 'sheep', 'grapeWitch'],
  sunset: ['lion', 'sunFairy', 'dragon', 'smallPrincess'],
  star: ['owl', 'starWizard', 'angel', 'rainbowQueen'],
}
export const FRIENDS: readonly Friend[] = ISLANDS.flatMap((island) => HOMES[island])
export const PER_ISLAND = 4

export const ORNAMENTS = ['tulips', 'balloons', 'lamp', 'pinwheel'] as const
export type Ornament = (typeof ORNAMENTS)[number]
export const ORNAMENTS_PER_ISLAND = 8
export const ORNAMENTS_MAX = ISLANDS.length * ORNAMENTS_PER_ISLAND

export const friendsOn = (island: Island, rounds: number): readonly Friend[] =>
  HOMES[island].slice(0, Math.max(0, rounds - ISLANDS.indexOf(island) * PER_ISLAND))

/** 0: all gray. 1: all its colours. */
export const colourOf = (island: Island, rounds: number): number => friendsOn(island, rounds).length / PER_ISLAND

export function ornamentsOn(island: Island, rounds: number): Ornament[] {
  const all = Math.min(ORNAMENTS_MAX, Math.max(0, rounds - FRIENDS.length))
  const here = Math.floor((all + ISLANDS.length - 1 - ISLANDS.indexOf(island)) / ISLANDS.length)
  return Array.from({ length: here }, (_, i) => ORNAMENTS[(i + ISLANDS.indexOf(island)) % ORNAMENTS.length])
}

/** An island shows itself when the one before is full of colour. */
export const openIslands = (rounds: number): Island[] => ISLANDS.filter((_, i) => rounds >= i * PER_ISLAND)

export interface Gift {
  island: Island
  friend?: Friend
  ornament?: Ornament
}

/** What the last finished round has brought. */
export function giftAfter(rounds: number): Gift | null {
  if (rounds < 1) return null
  const n = rounds - 1
  if (n < FRIENDS.length) return { island: ISLANDS[Math.floor(n / PER_ISLAND)], friend: FRIENDS[n] }
  const island = ISLANDS[(n - FRIENDS.length) % ISLANDS.length]
  return n - FRIENDS.length < ORNAMENTS_MAX ? { island, ornament: ornamentsOn(island, rounds).at(-1) } : { island }
}
