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

export const sameMember = (a: Member, b: Member): boolean => a.friend === b.friend && a.instrument === b.instrument && a.count === b.count
