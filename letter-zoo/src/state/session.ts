import { AREAS, LANGS, animalsIn, areaOf, findsOf, isKnown, isOpen, unfinishedArea, type Animal, type Area, type Finds } from '../rules/animals'
import { isDone, type Board, type Word } from '../rules/board'
import { pick, type Random } from '../rules/random'
import { makeRound } from '../rules/round'
import { isAlone, pointsFor, scoreOf } from '../rules/score'
import type { Save } from './save'

export const boardOf = (save: Save): Board | null => save.round && save.round.boards[save.round.at]

/** Goes on with the round there is, unless the child has chosen another area; or begins one:
 * there, or where something is left to find. */
export function explore(save: Save, area: Area | undefined, random: Random): Save {
  if (save.round && (area === undefined || area === save.round.area)) return save
  const where = area && isOpen(save.finds, area) ? area : (unfinishedArea(save.finds) ?? pick(AREAS, random))
  return { ...save, round: makeRound(where, save.finds, save.rounds, random) }
}

/** Where to play on after `area`: there, as long as it has a name left to be found, then
 * where there is one. In a finished zoo it goes round. */
export function nextArea(finds: Finds, area: Area): Area {
  if (animalsIn(area).some((a) => !isKnown(finds, a))) return area
  return unfinishedArea(finds) ?? AREAS[(AREAS.indexOf(area) + 1) % AREAS.length]
}

/** `helped`: the letters had to fidget, or the card was asked for hidden ones. */
export function findWord(save: Save, index: number, helped: boolean): Save {
  const { round, finds } = save
  const board = boardOf(save)
  const word = board?.words[index]
  if (!round || !board || !word || word.found) return save
  const points = pointsFor(word, finds, round.run, helped)
  const words = board.words.map((w, i) => (i === index ? { ...w, found: true, points } : w))
  const counts = finds[word.animal] ?? { ja: 0, en: 0 }
  return {
    ...save,
    round: { ...round, run: isAlone(points) ? round.run + 1 : 0, boards: round.boards.map((b, i) => (i === round.at ? { ...b, words } : b)) },
    finds: { ...finds, [word.animal]: { ...counts, [word.lang]: counts[word.lang] + 1 } },
  }
}

export interface Arrival {
  area: Area
  /** Without those who were only visiting. */
  animals: Animal[]
  /** Those of them who have never lived here before. */
  newcomers: Animal[]
  /** In the order of the boards. */
  words: Word[]
  score: number
  /** The highest score before this round. */
  best: number
}

/** On to the next board once this one is done, or home to the zoo after the last. */
export function advance(save: Save): { save: Save; arrival: Arrival | null } {
  const { round } = save
  const board = boardOf(save)
  if (!round || !board || !isDone(board)) return { save, arrival: null }
  if (round.at + 1 < round.boards.length) return { save: { ...save, round: { ...round, at: round.at + 1 } }, arrival: null }
  const words = round.boards.flatMap((b) => b.words)
  const animals = [...new Set(words.map((w) => w.animal))].filter((a) => areaOf(a) === round.area)
  const inRound = (animal: Animal) => words.filter((w) => w.animal === animal).length
  const newcomers = animals.filter((a) => LANGS.reduce((sum, lang) => sum + findsOf(save.finds, a, lang), 0) === inRound(a))
  const score = scoreOf(round)
  return {
    save: { ...save, round: null, rounds: save.rounds + 1, best: Math.max(save.best, score) },
    arrival: { area: round.area, animals, newcomers, words, score, best: save.best },
  }
}
