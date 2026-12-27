import type { Category, Level, ProgressState } from './types'
import type { SudokuMode } from './questionGenerators/sudoku'

/** ホームのカードのうち、見本選び（GamePickScreen）を開くもの (docs/functional-design.md 3.2). */
export type PickSubject = 'subtraction' | 'logic'

/** A small picture of a question the pick really asks — data only, drawn by
 * components/GamePreview.tsx. */
export type PreviewSpec =
  | { kind: 'minus'; a: number; b: number; apples: boolean }
  | { kind: 'missing'; a: number; b: number }
  | { kind: 'oddOneOut'; words: string[]; odd: string }
  | { kind: 'pattern'; symbols: string[] }
  | { kind: 'compare'; numbers: number[] }
  | { kind: 'opposite'; word: string }
  | { kind: 'miniSudoku'; grid: (number | null)[][] }
  | { kind: 'classicSudoku' }

export interface GamePick {
  category: Category
  level: Level
  sudokuMode?: SudokuMode
  preview: PreviewSpec
}

const MINI_SOLUTION = [
  [0, 1, 2, 3],
  [2, 3, 0, 1],
  [1, 0, 3, 2],
  [3, 2, 1, 0],
]

/** `mask` marks the blanks with a dot, one string per row. */
function miniGrid(mask: string[]): (number | null)[][] {
  return MINI_SOLUTION.map((row, r) => row.map((v, c) => (mask[r][c] === '.' ? null : v)))
}

const mini = (level: Level, mask: string[]): GamePick => ({
  category: 'sudoku',
  level,
  sudokuMode: 'mini',
  preview: { kind: 'miniSudoku', grid: miniGrid(mask) },
})

/** Fixed pictures in a fixed order: a child finds a game again by its place and its picture,
 * so neither may change from visit to visit. */
export const GAME_PICKS: Record<PickSubject, GamePick[]> = {
  subtraction: [
    { category: 'subtraction', level: 1, preview: { kind: 'minus', a: 5, b: 2, apples: true } },
    { category: 'subtraction', level: 2, preview: { kind: 'minus', a: 8, b: 3, apples: true } },
    { category: 'subtraction', level: 3, preview: { kind: 'minus', a: 14, b: 3, apples: true } },
    { category: 'subtraction', level: 4, preview: { kind: 'minus', a: 13, b: 7, apples: false } },
    { category: 'subtraction', level: 5, preview: { kind: 'minus', a: 50, b: 20, apples: false } },
    { category: 'subtraction', level: 6, preview: { kind: 'minus', a: 24, b: 8, apples: false } },
    { category: 'missingOperandSubtraction', level: 1, preview: { kind: 'missing', a: 8, b: 3 } },
    { category: 'missingOperandSubtraction', level: 2, preview: { kind: 'missing', a: 50, b: 20 } },
  ],
  logic: [
    {
      category: 'logic',
      level: 1,
      preview: { kind: 'oddOneOut', words: ['dog', 'cat', 'banana', 'rabbit'], odd: 'banana' },
    },
    {
      category: 'logic',
      level: 2,
      preview: { kind: 'oddOneOut', words: ['apple', 'carrot', 'grape', 'peach'], odd: 'carrot' },
    },
    { category: 'logic', level: 3, preview: { kind: 'pattern', symbols: ['🔴', '🔵', '🟡', '🔴', '🔵'] } },
    { category: 'logic', level: 4, preview: { kind: 'compare', numbers: [3, 12, 7, 5] } },
    { category: 'logic', level: 5, preview: { kind: 'opposite', word: 'elephant' } },
    mini(1, ['#.##', '##.#', '.##.', '#.##']),
    mini(2, ['#..#', '.##.', '#..#', '.##.']),
    mini(3, ['.#..', '#..#', '..#.', '.#.#']),
    { category: 'sudoku', level: 1, sudokuMode: 'classic', preview: { kind: 'classicSudoku' } },
  ],
}

/** 「つづき」. ひきざん is a difficulty ladder, so it is the level the child is on. ろんり's
 * levels are different kinds of puzzle, so it is a kind not played yet (lowest ★ first),
 * otherwise the one played longest ago; すうどく takes no part. */
export function featuredPick(subject: PickSubject, progress: ProgressState): GamePick {
  const picks = GAME_PICKS[subject].filter((p) => p.category === subject)
  if (subject === 'subtraction') {
    return picks.find((p) => p.level === progress.subtraction.level) ?? picks[0]
  }
  const played = progress.logic.playedLevels ?? []
  return (
    picks.find((p) => !played.includes(p.level)) ??
    picks.reduce((oldest, p) => (played.indexOf(p.level) < played.indexOf(oldest.level) ? p : oldest))
  )
}
