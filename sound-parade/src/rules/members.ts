export type Friend =
  | 'rabbit' | 'chick' | 'bear' | 'kitten' | 'puppy' | 'squirrel'
  | 'penguin' | 'sheep' | 'lion' | 'owl' | 'unicorn' | 'dragon'
export type Instrument = 'drum' | 'bell' | 'marimba' | 'harp' | 'tambourine'

/** One of the row: who, with what, and how many times it sounds in its turn. */
export interface Member {
  friend: Friend
  instrument: Instrument
  count: number
}
export const COUNT_MAX = 6

export type Size = 'low' | 'mid' | 'high'

/** How large, and so how low (docs/functional-design.md 3.2). */
export const SIZES: Record<Friend, Size> = {
  bear: 'low', lion: 'low', dragon: 'low',
  sheep: 'mid', rabbit: 'mid', owl: 'mid', kitten: 'mid', puppy: 'mid', unicorn: 'mid',
  chick: 'high', penguin: 'high', squirrel: 'high',
}

export const FRIENDS = Object.keys(SIZES) as Friend[]
export const INSTRUMENTS: Instrument[] = ['drum', 'bell', 'marimba', 'harp', 'tambourine']

const FAVOURITE: Record<Friend, Instrument> = {
  bear: 'drum', lion: 'tambourine', dragon: 'drum',
  sheep: 'harp', rabbit: 'bell', owl: 'harp', kitten: 'marimba', puppy: 'tambourine', unicorn: 'harp',
  chick: 'bell', penguin: 'tambourine', squirrel: 'marimba',
}

/** What a friend brings along, as long as it is here already. */
export function favouriteOf(friend: Friend, instruments: Instrument[]): Instrument {
  const favourite = FAVOURITE[friend]
  if (instruments.includes(favourite)) return favourite
  return SIZES[friend] === 'low' || friend === 'kitten' ? 'drum' : 'bell'
}

export const sameMember = (a: Member, b: Member): boolean => a.friend === b.friend && a.instrument === b.instrument && a.count === b.count
