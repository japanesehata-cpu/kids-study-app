import { EATERS, SIMILAR, hasTail, isSpecial, kindOf, pick, shuffled, ANIMALS, SPECIALS, type Friend, type Random } from './friends'
import { DIFFICULTIES } from './level'

/** だれかな、どこかな、おぼえてね、かげ、おとしもの (docs/functional-design.md 3.2). */
export const ROUND_KINDS = ['who', 'where', 'remember', 'shadow', 'snack'] as const
export type RoundKind = (typeof ROUND_KINDS)[number]
export const COVERS = ['bush', 'flowerbush', 'stump', 'log', 'rock', 'mushrooms'] as const
export type Cover = (typeof COVERS)[number]
export const TINTS = ['pink', 'blue', 'yellow', 'purple', 'green', 'orange'] as const
export type Tint = (typeof TINTS)[number]
export type Part = 'top' | 'tail'

export interface Round {
  kind: RoundKind
  /** Who is to be found. */
  target: Friend
  /** The cards, or who hides behind each of the covers; in the order shown. */
  friends: Friend[]
  covers: Cover[]
  part: Part
  tint: Tint | null
  /** How much can be seen; grows with every wrong guess. */
  step: number
}

export const GAME_SIZE = 5
export const MAX_STEP = 2
/** Nobody hides again before this many others have. */
export const RECENT_MAX = 6
/** More would be too much to keep in mind. */
const REMEMBER_MAX = 3
const SPECIALS_FROM = 2

/** Answered by touching a hiding place; the others by choosing a card. */
export const isByPlace = (kind: RoundKind): boolean => kind === 'where' || kind === 'remember'

/** The kinds come in one by one, and from then on every game has all of them. */
const FIRST_GAMES: RoundKind[][] = [
  ['who', 'who', 'where', 'who', 'where'],
  ['who', 'where', 'remember', 'who', 'remember'],
  ['who', 'shadow', 'where', 'shadow', 'remember'],
]
export const orderOf = (games: number, random: Random): RoundKind[] => FIRST_GAMES[games] ?? shuffled(ROUND_KINDS, random)

interface Situation {
  kind: RoundKind
  games: number
  level: number
  met: readonly Friend[]
  /** Not to hide now. */
  avoid: readonly Friend[]
}

function pickTarget({ kind, games, met, avoid }: Situation, random: Random): Friend {
  const all: readonly Friend[] = kind === 'snack' ? EATERS : games >= SPECIALS_FROM && random() < 1 / 3 ? SPECIALS : ANIMALS
  // Few have a snack, so all of those may have been here lately.
  const rested = all.filter((f) => !avoid.includes(f))
  const free = rested.length > 0 ? rested : all
  const strangers = free.filter((f) => !met.includes(f))
  return pick(strangers.length > 0 && random() < 0.6 ? strangers : free, random)
}

function pickOthers(target: Friend, kind: RoundKind, count: number, similar: boolean, random: Random): Friend[] {
  const all = (kind === 'snack' ? EATERS : kindOf(target)).filter((f) => f !== target)
  const alike = all.filter((f) => SIMILAR[target].includes(f))
  const different = all.filter((f) => !SIMILAR[target].includes(f))
  const [first, then] = similar ? [alike, different] : [different, alike]
  return [...shuffled(first, random), ...shuffled(then, random)].slice(0, count)
}

export function makeRound(situation: Situation, random: Random): Round {
  const { kind, level } = situation
  const { choices, sameColor, similar } = DIFFICULTIES[level]
  const count = kind === 'remember' ? Math.min(REMEMBER_MAX, choices) : choices
  const target = pickTarget(situation, random)
  const friends = shuffled([target, ...pickOthers(target, kind, count - 1, similar, random)], random)
  return {
    kind,
    target,
    friends,
    covers: shuffled(COVERS, random).slice(0, isByPlace(kind) ? count : 1),
    part: kind === 'who' && hasTail(target) && random() < 1 / 3 ? 'tail' : 'top',
    tint: sameColor && !isSpecial(target) ? pick(TINTS, random) : null,
    step: 0,
  }
}
