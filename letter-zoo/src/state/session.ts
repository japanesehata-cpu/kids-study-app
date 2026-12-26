import { AREAS, animalsIn, areaOf, isKnown, isOpen, unfinishedArea, type Animal, type Area, type Finds } from '../rules/animals'
import { isDone, type Board } from '../rules/board'
import { pick, type Random } from '../rules/random'
import { makeRound } from '../rules/round'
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

export function findWord(save: Save, index: number): Save {
  const { round, finds } = save
  const board = boardOf(save)
  const word = board?.words[index]
  if (!round || !board || !word || word.found) return save
  const words = board.words.map((w, i) => (i === index ? { ...w, found: true } : w))
  const counts = finds[word.animal] ?? { ja: 0, en: 0 }
  return {
    ...save,
    round: { ...round, boards: round.boards.map((b, i) => (i === round.at ? { ...b, words } : b)) },
    finds: { ...finds, [word.animal]: { ...counts, [word.lang]: counts[word.lang] + 1 } },
  }
}

export interface Arrival {
  area: Area
  /** Without those who were only visiting. */
  animals: Animal[]
}

/** On to the next board once this one is done, or home to the zoo after the last. */
export function advance(save: Save): { save: Save; arrival: Arrival | null } {
  const { round } = save
  const board = boardOf(save)
  if (!round || !board || !isDone(board)) return { save, arrival: null }
  if (round.at + 1 < round.boards.length) return { save: { ...save, round: { ...round, at: round.at + 1 } }, arrival: null }
  const animals = [...new Set(round.boards.flatMap((b) => b.words.map((w) => w.animal)))].filter((a) => areaOf(a) === round.area)
  return { save: { ...save, round: null, rounds: save.rounds + 1 }, arrival: { area: round.area, animals } }
}
