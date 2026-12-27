import { FRIENDS, INSTRUMENTS, type Friend, type Instrument } from './members'

export type Newcomer = Friend | Instrument

/** docs/functional-design.md 3.5: who is here from the start, and who joins after each parade. */
const FIRST: Newcomer[] = ['rabbit', 'chick', 'bear', 'kitten', 'drum', 'bell']
export const JOINING: Newcomer[] = [
  'marimba', 'puppy', 'squirrel', 'harp', 'penguin', 'sheep', 'lion', 'tambourine', 'owl', 'unicorn', 'dragon',
]

export interface Company {
  friends: Friend[]
  instruments: Instrument[]
}

/** In the order of joining, so that nobody moves when somebody new comes. */
export function companyAfter(parades: number): Company {
  const here = [...FIRST, ...JOINING.slice(0, parades)]
  return {
    friends: here.filter((n): n is Friend => FRIENDS.includes(n as Friend)),
    instruments: INSTRUMENTS.filter((i) => here.includes(i)),
  }
}

/** Who joins with the first march of the next parade. */
export const newcomerAfter = (parades: number): Newcomer | null => JOINING[parades] ?? null

export const PLACES = ['town', 'seaside', 'castle'] as const
export type Place = (typeof PLACES)[number]
export const placeOf = (parades: number): Place => PLACES[parades % PLACES.length]

/** docs/functional-design.md 3.4: how many march in a parade of one's own. */
export const rowSizeOf = (parades: number): number => (parades < 3 ? 4 : 6)
