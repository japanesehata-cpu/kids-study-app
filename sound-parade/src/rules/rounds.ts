import type { Company, Newcomer } from './company'
import { SIZES, type Friend, type Instrument, type Member } from './members'

export type Random = () => number

export const ROUNDS_PER_PARADE = 3

export interface Round {
  /** The finished row, the answer included. */
  members: Member[]
  /** After how many the counts repeat. */
  unit: number
  /** Who has not played yet: the child plays for this one. */
  open: number
  /** Wrong tries so far. */
  misses: number
}

type Pattern = 'AB' | 'AAB' | 'ABB' | 'ABC'

interface Difficulty {
  patterns: Pattern[]
  sizes: number[]
  counts: number
  /** Nobody looks different, so that only the counts tell. */
  alike: boolean
  /** The open place can be anywhere in the second repeat, not only at the end. */
  inside: boolean
}

/** docs/functional-design.md 3.7 */
export const DIFFICULTIES: Difficulty[] = [
  // Easier than four: the repeat is heard twice before the answer.
  { patterns: ['AB'], sizes: [6], counts: 3, alike: false, inside: false },
  { patterns: ['AB'], sizes: [4], counts: 3, alike: false, inside: false },
  { patterns: ['AB'], sizes: [4, 6], counts: 3, alike: true, inside: false },
  { patterns: ['ABC'], sizes: [6], counts: 3, alike: true, inside: false },
  { patterns: ['AAB', 'ABB', 'ABC'], sizes: [6], counts: 4, alike: true, inside: true },
]

/** The first round of a parade is there to warm up. */
export const levelOf = (level: number, step: number): number => (step === 0 ? Math.max(0, level - 1) : level)

export function pick<T>(from: readonly T[], random: Random): T {
  return from[Math.min(from.length - 1, Math.floor(random() * from.length))]
}

export function shuffle<T>(from: readonly T[], random: Random): T[] {
  const left = [...from]
  return from.map(() => left.splice(Math.min(left.length - 1, Math.floor(random() * left.length)), 1)[0])
}

interface Wanted {
  level: number
  company: Company
  /** The answer of the round before. */
  last: Member | null
}

export function makeRound({ level, company, last }: Wanted, random: Random): Round {
  const { patterns, sizes, counts, alike, inside } = DIFFICULTIES[level]
  const pattern = pick(patterns, random)
  const size = pick(sizes, random)
  const unit = pattern.length
  const open = inside ? unit + pick([...pattern].map((_, i) => i), random) : size - 1

  // Never the same answer twice in a row: whoever always hits twice is not to be right by chance.
  const possible = Array.from({ length: counts }, (_, i) => i + 1)
  const answer = pick(possible.filter((n) => n !== last?.count), random)
  const others = shuffle(possible.filter((n) => n !== answer), random)
  const letter = pattern[open % unit]
  const letters = [...new Set(pattern)]
  const countOf = (l: string) => (l === letter ? answer : others[letters.filter((x) => x !== letter).indexOf(l)])

  const instrument = pick(company.instruments.filter((i) => i !== last?.instrument), random)
  const cast = castOf(company.friends, random)
  const members = Array.from({ length: size }, (_, i): Member => ({
    friend: alike ? cast[0] : cast[i % 2],
    instrument,
    count: countOf(pattern[i % unit]),
  }))
  return { members, unit, open, misses: 0 }
}

/** The first two differ in size, and so clearly in sound. */
function castOf(friends: Friend[], random: Random, first = pick(friends, random)): Friend[] {
  const rest = shuffle(friends.filter((f) => f !== first), random)
  return [first, rest.find((f) => SIZES[f] !== SIZES[first]) ?? rest[0]]
}

/** Who takes part in a parade of one's own: whoever joined last always does. */
export function castFor({ friends, instruments }: Company, newest: Newcomer | null, random: Random): { friends: Friend[]; instrument: Instrument } {
  return {
    friends: castOf(friends, random, friends.find((f) => f === newest)),
    instrument: instruments.find((i) => i === newest) ?? pick(instruments, random),
  }
}

/** Whether somebody is heard to do the same as one repeat before. Without that there is no
 * rule to find, only a guess. */
export const showsRule = ({ members, unit, open }: Pick<Round, 'members' | 'unit' | 'open'>): boolean =>
  unit > 1 && members.some((m, i) => i >= unit && i !== open && i - unit !== open && m.count === members[i - unit].count)

export const answerOf = ({ members, open }: Round): Member => members[open]

/** Who stands at the same place of the repeat before, and shows how it goes after a wrong try. */
export const modelOf = ({ unit, open }: Round): number => open - unit
