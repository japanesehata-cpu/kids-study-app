import { readJson, removeKey, writeJson } from '../lib/storage'
import { ANIMALS, AREAS, LANGS, isOpen, nameOf, type Animal, type Area, type Finds, type Lang } from '../rules/animals'
import { LETTERS_MAX, isClear, neighbours, type Board, type Word } from '../rules/board'
import { KINDS, type Kind, type Round } from '../rules/round'

export const SAVE_KEY = 'letter-zoo:save:v1'

export interface Save {
  version: 1
  round: Round | null
  /** Finished so far. */
  rounds: number
  /** The highest score of a round. */
  best: number
  finds: Finds
}

export const emptySave = (): Save => ({ version: 1, round: null, rounds: 0, best: 0, finds: {} })

export function writeSave(save: Save): void {
  writeJson(SAVE_KEY, save)
}

/** Forgets everything but the sound setting: the next visit is like the very first. */
export function eraseSave(): void {
  removeKey(SAVE_KEY)
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null
const isCount = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0

function readFinds(raw: unknown): Finds {
  const finds: Finds = {}
  if (!isRecord(raw)) return finds
  for (const animal of ANIMALS) {
    const counts = raw[animal]
    if (!isRecord(counts)) continue
    const [ja, en] = LANGS.map((lang) => (isCount(counts[lang]) ? (counts[lang] as number) : 0))
    if (ja + en > 0) finds[animal] = { ja, en }
  }
  return finds
}

function readWord(raw: unknown, board: Pick<Board, 'cols' | 'rows' | 'cells'>): Word | null {
  if (!isRecord(raw) || !ANIMALS.includes(raw.animal as Animal) || !LANGS.includes(raw.lang as Lang) || !Array.isArray(raw.path)) return null
  const [animal, lang, path] = [raw.animal as Animal, raw.lang as Lang, raw.path as number[]]
  const name = [...nameOf(animal, lang)]
  const fits = path.length === name.length && path.every((cell, i) => board.cells[cell] === name[i] && (i === 0 || neighbours(board, path[i - 1]).includes(cell)))
  return fits ? { animal, lang, path, found: raw.found === true, ...(isCount(raw.points) && { points: raw.points }) } : null
}

function readBoard(raw: unknown): Board | null {
  if (!isRecord(raw) || !isCount(raw.cols) || !isCount(raw.rows) || !Array.isArray(raw.cells) || !Array.isArray(raw.words)) return null
  const { cols, rows, cells } = raw as unknown as Board
  if (cells.length !== cols * rows || cells.length > LETTERS_MAX || cells.some((c) => c !== null && typeof c !== 'string')) return null
  const words = raw.words.map((w) => readWord(w, { cols, rows, cells }))
  if (words.length === 0 || words.includes(null)) return null
  const board = { cols, rows, cells, words: words as Word[] }
  // A name that has changed since could no longer be found on an old board.
  return isClear(board) ? board : null
}

function readRound(raw: unknown, finds: Finds): Round | null {
  if (!isRecord(raw) || !AREAS.includes(raw.area as Area) || !KINDS.includes(raw.kind as Kind) || !Array.isArray(raw.boards)) return null
  const boards = raw.boards.map(readBoard)
  if (!isOpen(finds, raw.area as Area) || boards.includes(null) || !isCount(raw.at) || raw.at >= boards.length) return null
  return { area: raw.area as Area, kind: raw.kind as Kind, boards: boards as Board[], at: raw.at, run: isCount(raw.run) ? raw.run : 0 }
}

/** Reads the save piece by piece: a damaged part goes back to its initial state without
 * taking the rest (above all, the zoo) with it. */
export function loadSave(): Save {
  const raw = readJson(SAVE_KEY)
  if (!isRecord(raw)) return emptySave()
  const finds = readFinds(raw.finds)
  return { version: 1, finds, rounds: isCount(raw.rounds) ? raw.rounds : 0, best: isCount(raw.best) ? raw.best : 0, round: readRound(raw.round, finds) }
}
