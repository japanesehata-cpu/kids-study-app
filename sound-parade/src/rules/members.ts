export type Friend =
  | 'rabbit' | 'chick' | 'bear' | 'kitten' | 'puppy' | 'squirrel'
  | 'penguin' | 'sheep' | 'lion' | 'owl' | 'unicorn' | 'dragon'
export type Instrument = 'drum' | 'bell' | 'marimba' | 'harp' | 'tambourine'

/** One of the row: who, and with what. */
export interface Member {
  friend: Friend
  instrument: Instrument
}

export type Size = 'low' | 'mid' | 'high'

/** The steps of the chord, from its lowest note up. Two in one place sound together. */
type Tune = (number | [number, number])[]

interface Manner {
  /** How large, and so how low. */
  size: Size
  /** Which of the four parts of a turn sound: one hop each. */
  beats: number[]
  tune: Tune
}

/** docs/functional-design.md 3.2 */
export const MANNERS: Record<Friend, Manner> = {
  bear: { size: 'low', beats: [0], tune: [0] },
  lion: { size: 'low', beats: [0, 2], tune: [0, 2] },
  dragon: { size: 'low', beats: [0, 1, 2], tune: [0, 1, 2] },
  sheep: { size: 'mid', beats: [0], tune: [[0, 1]] },
  rabbit: { size: 'mid', beats: [0, 2], tune: [0, 2] },
  owl: { size: 'mid', beats: [0, 2], tune: [1, 1] },
  kitten: { size: 'mid', beats: [0, 1], tune: [1, 2] },
  puppy: { size: 'mid', beats: [0, 1, 2], tune: [1, 1, 2] },
  unicorn: { size: 'mid', beats: [0, 1, 2, 3], tune: [0, 1, 2, 3] },
  chick: { size: 'high', beats: [0, 1, 2], tune: [1, 1, 1] },
  penguin: { size: 'high', beats: [0, 2], tune: [2, 0] },
  squirrel: { size: 'high', beats: [0, 1, 2, 3], tune: [0, 1, 0, 2] },
}

export const FRIENDS = Object.keys(MANNERS) as Friend[]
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
  return MANNERS[friend].size === 'low' || friend === 'kitten' ? 'drum' : 'bell'
}

export const sameMember = (a: Member, b: Member): boolean => a.friend === b.friend && a.instrument === b.instrument
