import type { Company } from './company'
import { FRIENDS, INSTRUMENTS, MANNERS, favouriteOf, sameMember, type Friend, type Instrument, type Member } from './members'

export type Random = () => number

export const ROUND_KINDS = ['next', 'copy', 'hold'] as const
export type RoundKind = (typeof ROUND_KINDS)[number]
export const ROUNDS_PER_PARADE = 3

export interface Round {
  kind: RoundKind
  /** The finished row. */
  members: Member[]
  /** The places the child fills, in this order. */
  open: number[]
  options: Member[]
  /** How many of the open places are filled. */
  filled: number
  /** Wrong tries for the present place. */
  misses: number
  /** Not a single wrong try so far. */
  clean: boolean
}

export type Pattern = 'AB' | 'AAB' | 'ABB' | 'ABC'

interface Difficulty {
  next: { patterns: Pattern[]; size: number; choices: number }
  hold: { patterns: Pattern[]; size: number; choices: number }
  copy: { size: number; choices: number }
  /** The open place can be anywhere in the second repeat, not only at the end. */
  inside: boolean
  /** The friends of the pattern differ in size, and so clearly in sound. */
  sizes: boolean
}

/** docs/functional-design.md 3.7 */
export const DIFFICULTIES: Difficulty[] = [
  { next: { patterns: ['AB'], size: 4, choices: 2 }, hold: { patterns: ['AB'], size: 4, choices: 2 }, copy: { size: 2, choices: 2 }, inside: false, sizes: true },
  { next: { patterns: ['AB'], size: 6, choices: 3 }, hold: { patterns: ['AB'], size: 6, choices: 3 }, copy: { size: 3, choices: 3 }, inside: false, sizes: true },
  { next: { patterns: ['AAB', 'ABB'], size: 6, choices: 3 }, hold: { patterns: ['AB'], size: 6, choices: 3 }, copy: { size: 3, choices: 4 }, inside: false, sizes: false },
  { next: { patterns: ['ABC'], size: 6, choices: 3 }, hold: { patterns: ['AAB', 'ABB'], size: 6, choices: 3 }, copy: { size: 4, choices: 4 }, inside: false, sizes: false },
  { next: { patterns: ['AAB', 'ABB', 'ABC'], size: 6, choices: 4 }, hold: { patterns: ['AAB', 'ABB', 'ABC'], size: 6, choices: 4 }, copy: { size: 4, choices: 5 }, inside: true, sizes: false },
]

/** docs/functional-design.md 3.7: the kinds of a parade's three rounds. */
export function kindsOf(parades: number, random: Random): RoundKind[] {
  if (parades === 0) return ['next', 'next', 'next']
  if (parades === 1) return ['next', 'copy', 'next']
  if (parades === 2) return ['next', 'copy', 'hold']
  return shuffle(ROUND_KINDS, random)
}

export function pick<T>(from: readonly T[], random: Random): T {
  return from[Math.min(from.length - 1, Math.floor(random() * from.length))]
}

export function shuffle<T>(from: readonly T[], random: Random): T[] {
  const left = [...from]
  return from.map(() => left.splice(Math.min(left.length - 1, Math.floor(random() * left.length)), 1)[0])
}

const others = <T,>(all: readonly T[], not: readonly T[]): T[] => all.filter((x) => !not.includes(x))

interface Wanted {
  kind: RoundKind
  level: number
  company: Company
  /** The answer of the round before, which is not asked for again right away. */
  last: Member | null
}

export function makeRound(wanted: Wanted, random: Random): Round {
  const { kind, last } = wanted
  const make = { next: makeNext, copy: makeCopy, hold: makeHold }[kind]
  const start = { kind, filled: 0, misses: 0, clean: true }
  let round = { ...start, ...make(wanted, random) }
  for (let i = 0; i < 20 && last && isRepeat(round, last); i++) round = { ...start, ...make(wanted, random) }
  return round
}

/** For instruments, who holds it does not matter. */
function isRepeat({ kind, members, open }: Round, last: Member): boolean {
  const answer = members[open[0]]
  return kind === 'hold' ? answer.instrument === last.instrument : answer.friend === last.friend
}

type Made = Pick<Round, 'members' | 'open' | 'options'>

const repeat = (pattern: Pattern, size: number): number[] =>
  Array.from({ length: size }, (_, i) => 'ABC'.indexOf(pattern[i % pattern.length]))

function openPlace(pattern: Pattern, size: number, inside: boolean, random: Random): number {
  return inside ? pick(Array.from({ length: size - pattern.length }, (_, i) => pattern.length + i), random) : size - 1
}

function makeNext({ level, company }: Wanted, random: Random): Made {
  const { next, inside, sizes } = DIFFICULTIES[level]
  const pattern = pick(next.patterns, random)
  const cast = shuffle(company.friends, random)
  if (sizes) {
    const other = cast.findIndex((f) => MANNERS[f].size !== MANNERS[cast[0]].size)
    ;[cast[1], cast[other]] = [cast[other], cast[1]]
  }
  const kinds = new Set(pattern).size
  // Different instruments make the repeat easier to hear.
  const instruments: Instrument[] = []
  for (const friend of cast) {
    const favourite = favouriteOf(friend, company.instruments)
    const free = others(company.instruments, instruments)
    instruments.push(instruments.includes(favourite) && free.length > 0 ? pick(free, random) : favourite)
  }
  const all = cast.map((friend, i): Member => ({ friend, instrument: instruments[i] }))
  const members = repeat(pattern, next.size).map((i) => all[i])
  // Those of the pattern first: they are the ones worth thinking about.
  const options = shuffle(all.slice(0, Math.max(kinds, next.choices)).slice(0, next.choices), random)
  return { members, open: [openPlace(pattern, next.size, inside, random)], options }
}

function makeHold({ level, company }: Wanted, random: Random): Made {
  const { hold, inside } = DIFFICULTIES[level]
  // With fewer than six friends somebody would have to come twice, and that is a pattern too.
  const enough = company.friends.length >= hold.size
  const size = enough ? hold.size : 4
  const possible = enough ? hold.patterns.filter((p) => new Set(p).size <= company.instruments.length) : (['AB'] as Pattern[])
  const pattern = pick(possible, random)
  const instruments = shuffle(company.instruments, random)
  const friends = shuffle(company.friends, random).slice(0, size)
  const members = repeat(pattern, size).map((kind, i): Member => ({ friend: friends[i], instrument: instruments[kind] }))
  const open = openPlace(pattern, size, inside, random)
  const options = shuffle(instruments.slice(0, Math.max(new Set(pattern).size, hold.choices)), random)
  return { members, open: [open], options: options.map((instrument) => ({ friend: members[open].friend, instrument })) }
}

function makeCopy({ level, company }: Wanted, random: Random): Made {
  const { copy } = DIFFICULTIES[level]
  const cast = shuffle(company.friends, random)
    .slice(0, copy.choices)
    .map((friend): Member => ({ friend, instrument: favouriteOf(friend, company.instruments) }))
  const members = cast.slice(0, copy.size)
  return { members, open: members.map((_, i) => i), options: shuffle(cast, random) }
}

export const isFull = (round: Round): boolean => round.filled >= round.open.length
export const nextPlace = (round: Round): number => round.open[round.filled]
export const answerOf = (round: Round): Member => round.members[nextPlace(round)]

/** Where the same one of the pattern stands already: the clue after two wrong tries. */
export function clueOf(round: Round): number[] {
  if (round.kind === 'copy' || round.misses < 2 || isFull(round)) return []
  const place = nextPlace(round)
  const same = round.kind === 'hold' ? (m: Member) => m.instrument === round.members[place].instrument : (m: Member) => sameMember(m, round.members[place])
  return round.members.flatMap((m, i) => (i !== place && same(m) ? [i] : []))
}

export const isMember = (v: unknown): v is Member =>
  typeof v === 'object' && v !== null && FRIENDS.includes((v as Member).friend as Friend) && INSTRUMENTS.includes((v as Member).instrument)
