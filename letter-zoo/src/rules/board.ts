import { ANIMALS, LANGS, nameOf, type Animal, type Lang } from './animals'
import { pick, shuffled, type Random } from './random'

export interface Word {
  animal: Animal
  lang: Lang
  /** The numbers of its cells, in reading order. */
  path: number[]
  found: boolean
  /** What it brought when it was found. */
  points?: number
}

export interface Board {
  cols: number
  rows: number
  /** Row by row; null is a flower. */
  cells: (string | null)[]
  words: Word[]
}

export type Name = Pick<Word, 'animal' | 'lang'>
type Grid = Pick<Board, 'cols' | 'rows'>

const GRIDS: Grid[] = [{ cols: 3, rows: 3 }, { cols: 3, rows: 4 }, { cols: 4, rows: 4 }]
export const LETTERS_MAX = 16
const TRIES = 160

const lettersOf = ({ animal, lang }: Name) => [...nameOf(animal, lang)]
export const countLetters = (names: Name[]) => names.reduce((sum, name) => sum + lettersOf(name).length, 0)

/** Above, below, left and right. `gentle` leaves only the two directions of reading. */
export function neighbours({ cols, rows }: Grid, cell: number, gentle = false): number[] {
  const x = cell % cols
  const y = Math.floor(cell / cols)
  const next: number[] = []
  if (x + 1 < cols) next.push(cell + 1)
  if (y + 1 < rows) next.push(cell + cols)
  if (gentle) return next
  if (x > 0) next.push(cell - 1)
  if (y > 0) next.push(cell - cols)
  return next
}

/** Every way to trace the name on the board. */
export function pathsOf(board: Pick<Board, 'cols' | 'rows' | 'cells'>, name: string): number[][] {
  const letters = [...name]
  const found: number[][] = []
  const walk = (path: number[]) => {
    if (path.length === letters.length) return void found.push(path)
    const next = path.length === 0 ? board.cells.map((_, i) => i) : neighbours(board, path[path.length - 1])
    for (const cell of next) if (board.cells[cell] === letters[path.length] && !path.includes(cell)) walk([...path, cell])
  }
  walk([])
  return found
}

const liesInside = (path: number[], whole: number[]): boolean => {
  const at = whole.indexOf(path[0])
  const step = path.length > 1 ? whole.indexOf(path[1]) - at : 1
  return at >= 0 && Math.abs(step) === 1 && path.every((cell, i) => whole[at + i * step] === cell)
}

/** Each hidden name can be traced in exactly one way, and no other animal can be, except inside
 * a longer name (うま in しまうま): a letter spent on the wrong word would leave the rest without
 * a solution. */
export function isClear(board: Board): boolean {
  const letters = new Set(board.cells)
  return ANIMALS.every((animal) =>
    LANGS.every((lang) => {
      const name = nameOf(animal, lang)
      const hidden = board.words.some((w) => w.animal === animal && w.lang === lang)
      if (!hidden && [...name].some((letter) => !letters.has(letter))) return true
      const paths = pathsOf(board, name)
      return hidden ? paths.length === 1 : paths.every((path) => board.words.some((w) => liesInside(path, w.path)))
    }),
  )
}

function place(grid: Grid, names: Name[], gentle: boolean, random: Random): Word[] | null {
  const free = new Set(Array.from({ length: grid.cols * grid.rows }, (_, i) => i))
  const words: Word[] = []
  for (const name of [...names].sort((a, b) => lettersOf(b).length - lettersOf(a).length)) {
    const length = lettersOf(name).length
    const walk = (path: number[]): number[] | null => {
      if (path.length === length) return path
      const next = path.length === 0 ? [...free] : neighbours(grid, path[path.length - 1], gentle).filter((c) => free.has(c) && !path.includes(c))
      for (const cell of shuffled(next, random)) {
        const whole = walk([...path, cell])
        if (whole) return whole
      }
      return null
    }
    const path = walk([])
    if (!path) return null
    for (const cell of path) free.delete(cell)
    words.push({ ...name, path, found: false })
  }
  // In the order they were asked for, which is that of the cards.
  return names.map((name) => words.find((w) => w.animal === name.animal && w.lang === name.lang)!)
}

const ALPHABET: Record<Lang, string[]> = {
  ja: [...new Set(ANIMALS.flatMap((a) => [...nameOf(a, 'ja')]))],
  en: [...new Set(ANIMALS.flatMap((a) => [...nameOf(a, 'en')]))],
}

function fill(grid: Grid, words: Word[], decoys: boolean, random: Random): Board {
  const cells: (string | null)[] = Array(grid.cols * grid.rows).fill(null)
  for (const word of words) lettersOf(word).forEach((letter, i) => (cells[word.path[i]] = letter))
  const langs = [...new Set(words.map((w) => w.lang))]
  return { ...grid, words, cells: cells.map((c) => c ?? (decoys ? pick(ALPHABET[pick(langs, random)], random) : null)) }
}

export interface Ease {
  gentle: boolean
  decoys: boolean
}

/** Tries as asked at first, then gives up the gentle directions, the decoys, and in the end
 * the tight fit. */
export function makeBoard(names: Name[], { gentle, decoys }: Ease, random: Random): Board {
  const size = countLetters(names)
  for (const grid of GRIDS.filter((g) => g.cols * g.rows >= size)) {
    for (const ease of [{ gentle, decoys }, { gentle: false, decoys }, { gentle: false, decoys: false }]) {
      for (let i = 0; i < TRIES; i++) {
        const words = place(grid, names, ease.gentle, random)
        const board = words && fill(grid, words, ease.decoys, random)
        if (board && isClear(board)) return board
      }
    }
  }
  throw new Error(`No board for ${names.map((n) => nameOf(n.animal, n.lang)).join(' ')}`)
}

const startsWith = (whole: number[], part: number[], from = 0) => part.every((cell, i) => whole[from + i] === cell)

export type Trace =
  | { kind: 'word'; index: number }
  /** The beginning of a name: worth keeping. */
  | { kind: 'start' }
  /** From the middle of a name: the child is near. */
  | { kind: 'part' }
  | { kind: 'none' }

export function judgeTrace(board: Board, path: number[]): Trace {
  const open = board.words.filter((w) => !w.found)
  const word = open.find((w) => w.path.length === path.length && startsWith(w.path, path))
  if (word) return { kind: 'word', index: board.words.indexOf(word) }
  if (path.length > 0 && open.some((w) => startsWith(w.path, path))) return { kind: 'start' }
  if (path.length > 1 && open.some((w) => w.path.some((_, from) => startsWith(w.path, path, from)))) return { kind: 'part' }
  return { kind: 'none' }
}

export const isUsed = (board: Board, cell: number) => board.words.some((w) => w.found && w.path.includes(cell))
export const isDone = (board: Board) => board.words.every((w) => w.found)

/** The path after a finger slides onto a cell: longer, or one back. */
export function extend(board: Board, path: number[], cell: number): number[] {
  if (board.cells[cell] === null || isUsed(board, cell)) return path
  const at = path.indexOf(cell)
  if (at >= 0) return at === path.length - 2 ? path.slice(0, -1) : path
  if (path.length > 0 && neighbours(board, path[path.length - 1]).includes(cell)) return [...path, cell]
  return path.length === 0 ? [cell] : path
}

/** The path when a finger comes down: on with the name that was begun, or a new one. */
export function press(board: Board, path: number[], cell: number): number[] {
  if (board.cells[cell] === null || isUsed(board, cell)) return path
  const at = path.indexOf(cell)
  if (at >= 0) return path.slice(0, at + 1)
  const longer = extend(board, path, cell)
  const { kind } = judgeTrace(board, longer)
  return longer !== path && (kind === 'word' || kind === 'start') ? longer : [cell]
}
