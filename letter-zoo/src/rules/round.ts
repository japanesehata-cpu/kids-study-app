import { ANIMALS, animalsIn, doClash, findsOf, isHome, isKnown, nameOf, type Animal, type Area, type Finds, type Lang } from './animals'
import { LETTERS_MAX, countLetters, makeBoard, type Board, type Name } from './board'
import { shuffled, type Random } from './random'

export const KINDS = ['plain', 'secret', 'mixed'] as const
export type Kind = (typeof KINDS)[number]

export interface Round {
  area: Area
  kind: Kind
  /** Japanese, then English; one alone when they are mixed. */
  boards: Board[]
  /** The board being played. */
  at: number
  /** How many were found without help, one after another, up to now. */
  run: number
}

const NEW_MAX = 2
const ENGLISH_MAX = 3
const FIRST_SPECIAL = 4
const SPECIAL_EVERY = 3
/** Not simply in turn: the first round in a new area is always plain, and every other special
 * round can fall on one. */
const SPECIALS: Kind[] = ['secret', 'mixed', 'mixed', 'secret']

/** After so many finished rounds (docs/functional-design.md 3.6). */
export function easeAfter(rounds: number) {
  return {
    animals: rounds === 0 ? 2 : rounds < 6 ? 3 : 4,
    gentle: { ja: rounds < 3, en: rounds < 8 },
    decoys: rounds >= 5,
    englishLetters: rounds < 3 ? 9 : LETTERS_MAX,
  }
}

export function kindAfter(rounds: number): Kind {
  const since = rounds - FIRST_SPECIAL
  if (since < 0 || since % SPECIAL_EVERY !== 0) return 'plain'
  return SPECIALS[(since / SPECIAL_EVERY) % SPECIALS.length]
}

const names = (animals: Animal[], lang: Lang): Name[] => animals.map((animal) => ({ animal, lang }))

/** Takes from the list, in order, whatever still fits and does not clash. */
function fitting(from: Animal[], count: number, letters: number, langs: Lang[]): Animal[] {
  const taken: Animal[] = []
  for (const animal of from) {
    const size = countLetters(langs.flatMap((lang) => names([...taken, animal], lang)))
    if (taken.length < count && size <= letters && !taken.some((other) => doClash(other, animal))) taken.push(animal)
  }
  return taken
}

export function chooseAnimals(area: Area, finds: Finds, count: number, random: Random): Animal[] {
  const here = animalsIn(area)
  const total = (a: Animal) => findsOf(finds, a, 'ja') + findsOf(finds, a, 'en')
  const homeFrom = (animals: Animal[]) =>
    shuffled(animals.filter((a) => isHome(finds, a)), random).sort((a, b) => Number(isKnown(finds, a)) - Number(isKnown(finds, b)) || total(a) - total(b))
  const strangers = here.filter((a) => !isHome(finds, a)).slice(0, NEW_MAX)
  // In a new area hardly anybody lives yet: friends from the others come to visit.
  const visitors = homeFrom(ANIMALS.filter((a) => !here.includes(a)))
  return fitting([...strangers, ...homeFrom(here), ...visitors], count, LETTERS_MAX, ['ja'])
}

export function makeRound(area: Area, finds: Finds, rounds: number, random: Random): Round {
  const ease = easeAfter(rounds)
  const home = shuffled(animalsIn(area).filter((a) => isHome(finds, a)), random)
  const kind = home.length < 2 ? 'plain' : kindAfter(rounds)
  const board = (list: Name[], gentle: boolean) => makeBoard(list, { gentle, decoys: ease.decoys }, random)

  if (kind === 'mixed') {
    const both = fitting(home, 2, LETTERS_MAX, ['ja', 'en'])
    return { area, kind, at: 0, run: 0, boards: [board([...names(both, 'ja'), ...names(both, 'en')], false)] }
  }
  const animals = shuffled(kind === 'secret' ? fitting(home, 3, LETTERS_MAX, ['ja']) : chooseAnimals(area, finds, ease.animals, random), random)
  const wanted = [...animals].sort(
    (a, b) => Math.min(1, findsOf(finds, a, 'en')) - Math.min(1, findsOf(finds, b, 'en')) || nameOf(a, 'en').length - nameOf(b, 'en').length,
  )
  const english = fitting(wanted, ENGLISH_MAX, ease.englishLetters, ['en'])
  return {
    area, kind, at: 0, run: 0,
    boards: [board(names(animals, 'ja'), ease.gentle.ja), board(names(animals.filter((a) => english.includes(a)), 'en'), ease.gentle.en)],
  }
}

/** Which letters of the English name the card shows: fewer each time it has been found. */
export function shownLetters(name: string, found: number): boolean[] {
  const shown = found === 0 ? name.length : found === 1 ? name.length - 1 : found === 2 ? 1 : 0
  return [...name].map((_, i) => i < shown)
}
