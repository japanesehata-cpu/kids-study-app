import type { Category, Level, ProgressState } from './types'
import type { ClockMode } from './questionGenerators/clock'
import type { SudokuMode } from './questionGenerators/sudoku'

/** What 見本選び (GamePickScreen) can be opened for (docs/functional-design.md 3.2). */
export type PickSubject =
  | 'addition'
  | 'subtraction'
  | 'english'
  | 'logic'
  | 'hiragana'
  | 'katakana'
  | 'alphabet'
  | 'kanji'
  | 'kanji2'
  | 'clock'
  | 'spotDifference'
  | 'money'
  | 'sudokuClassic'

/** Subjects that share one card on Home and are switched by tabs on 見本選び, in tab order. */
const SIBLINGS: PickSubject[][] = [
  ['hiragana', 'katakana', 'alphabet'],
  ['kanji', 'kanji2'],
]

/** The tabs to show for a subject; just the subject itself when it has a card of its own. */
export function siblingSubjects(subject: PickSubject): PickSubject[] {
  return SIBLINGS.find((group) => group.includes(subject)) ?? [subject]
}

/** A small picture of a question the pick really asks — data only, drawn by
 * components/GamePreview.tsx. */
export type PreviewSpec =
  | { kind: 'sum'; operator: '+' | '−'; a: number; b: number; apples: boolean }
  | { kind: 'missing'; operator: '+' | '−'; a: number; b: number }
  | { kind: 'oddOneOut'; words: string[]; odd: string }
  | { kind: 'pattern'; symbols: string[] }
  | { kind: 'compare'; numbers: number[] }
  | { kind: 'opposite'; word: string }
  | { kind: 'miniSudoku'; grid: (number | null)[][] }
  | { kind: 'classicSudoku'; grid: (number | null)[][] }
  | { kind: 'readWord'; word: string; label: string }
  | { kind: 'hearWord'; word: string }
  | { kind: 'hearSentence'; colors: string[] }
  | { kind: 'hearLetter'; letters: string[] }
  | { kind: 'matchCase'; upper: string; lower: string }
  | { kind: 'trace'; text: string }
  | { kind: 'write' }
  | { kind: 'readClock' | 'setClock'; hour: number; minute: number }
  | { kind: 'spot'; scene: string; differences: string[] }
  | { kind: 'money'; amount: number; coins: string[] }

export interface QuizPick {
  category: Category
  level: Level
  clockMode?: ClockMode
  sudokuMode?: SudokuMode
  preview: PreviewSpec
}

/** Opens something other than a quiz: なぞる, きいて かく, or the 9×9 boards' own 見本選び. */
export interface OpenPick {
  open: 'trace' | 'write' | 'sudokuClassic'
  preview: PreviewSpec
}

export type GamePick = QuizPick | OpenPick

export const isQuizPick = (pick: GamePick): pick is QuizPick => 'category' in pick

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

const mini = (level: Level, mask: string[]): QuizPick => ({
  category: 'sudoku',
  level,
  sudokuMode: 'mini',
  preview: { kind: 'miniSudoku', grid: miniGrid(mask) },
})

/** A finished 9×9 board with `blanks` cells emptied, spread evenly over it. */
function classicGrid(blanks: number): (number | null)[][] {
  const empty = new Set(Array.from({ length: blanks }, (_, i) => (i * 32 + 4) % 81))
  return Array.from({ length: 9 }, (_, r) =>
    Array.from({ length: 9 }, (_, c) => (empty.has(r * 9 + c) ? null : ((r * 3 + Math.floor(r / 3) + c) % 9) + 1)),
  )
}

const LEVELS: Level[] = [1, 2, 3, 4, 5, 6]

/** ★1, ★2, … of one category, one per picture. */
const ladder = (category: Category, previews: PreviewSpec[], more: Partial<QuizPick> = {}): QuizPick[] =>
  previews.map((preview, i) => ({ category, level: LEVELS[i], ...more, preview }))

const sums = (operator: '+' | '−', pairs: [number, number][]): PreviewSpec[] =>
  pairs.map(([a, b], i) => ({ kind: 'sum', operator, a, b, apples: i < 3 }))

const hearLetters = (...sets: string[]): PreviewSpec[] =>
  sets.map((set) => ({ kind: 'hearLetter', letters: set.split(' ') }))

const trace = (text: string): OpenPick => ({ open: 'trace', preview: { kind: 'trace', text } })
const WRITE: OpenPick = { open: 'write', preview: { kind: 'write' } }

/** One word per ★, longer each time; よむ and きく show the same ones side by side. */
const WORDS: [id: string, label: string][] = [
  ['cat', 'cat'],
  ['panda', 'panda'],
  ['penguin', 'penguin'],
  ['strawberry', 'strawberry'],
  ['hippopotamus', 'hippopotamus'],
]

const TIMES: [hour: number, minute: number][] = [[3, 0], [6, 30], [9, 15]]

/** Fixed pictures in a fixed order: a child finds a game again by its place and its picture,
 * so neither may change from visit to visit. */
export const GAME_PICKS: Record<PickSubject, GamePick[]> = {
  addition: [
    ...ladder('addition', sums('+', [[2, 1], [4, 3], [8, 4], [9, 7], [20, 30], [16, 8]])),
    ...ladder('missingOperandAddition', [
      { kind: 'missing', operator: '+', a: 5, b: 4 },
      { kind: 'missing', operator: '+', a: 30, b: 20 },
    ]),
  ],
  subtraction: [
    ...ladder('subtraction', sums('−', [[5, 2], [8, 3], [14, 3], [13, 7], [50, 20], [24, 8]])),
    ...ladder('missingOperandSubtraction', [
      { kind: 'missing', operator: '−', a: 8, b: 3 },
      { kind: 'missing', operator: '−', a: 50, b: 20 },
    ]),
  ],
  // Two columns on screen: よむ on the left, きく on the right.
  english: [
    ...WORDS.flatMap(([word, label], i): GamePick[] => [
      { category: 'englishSpelling', level: LEVELS[i], preview: { kind: 'readWord', word, label } },
      { category: 'englishListening', level: LEVELS[i], preview: { kind: 'hearWord', word } },
    ]),
    trace('cat'),
    { category: 'englishSentence', level: 1, preview: { kind: 'hearSentence', colors: ['#ff5f5f', '#5f9bff', '#ffd166'] } },
  ],
  logic: [
    ...ladder('logic', [
      { kind: 'oddOneOut', words: ['dog', 'cat', 'banana', 'rabbit'], odd: 'banana' },
      { kind: 'oddOneOut', words: ['apple', 'carrot', 'grape', 'peach'], odd: 'carrot' },
      { kind: 'pattern', symbols: ['🔴', '🔵', '🟡', '🔴', '🔵'] },
      { kind: 'compare', numbers: [3, 12, 7, 5] },
      { kind: 'opposite', word: 'elephant' },
    ]),
    mini(1, ['#.##', '##.#', '.##.', '#.##']),
    mini(2, ['#..#', '.##.', '#..#', '.##.']),
    mini(3, ['.#..', '#..#', '..#.', '.#.#']),
    { open: 'sudokuClassic', preview: { kind: 'classicSudoku', grid: classicGrid(43) } },
  ],
  sudokuClassic: ladder(
    'sudoku',
    [43, 49, 55].map((blanks) => ({ kind: 'classicSudoku', grid: classicGrid(blanks) })),
    { sudokuMode: 'classic' },
  ),
  hiragana: [...ladder('hiragana', hearLetters('あ い か し', 'た な ひ ま', 'め ぬ れ わ', 'きゃ しゅ ちょ にゃ')), trace('あ'), WRITE],
  katakana: [
    ...ladder('katakana', hearLetters('ア イ カ シ', 'タ ナ ヒ マ', 'ソ ン ワ ク', 'キャ シュ チョ ニャ', 'ファ ティ ウィ チェ')),
    trace('ア'),
    WRITE,
  ],
  alphabet: [
    ...ladder('alphabet', [...hearLetters('A B C D', 'a b c d'), { kind: 'matchCase', upper: 'A', lower: 'a' }]),
    trace('A'),
    WRITE,
  ],
  kanji: [...ladder('kanji', hearLetters('一 二 三 十', '日 月 火 水', '人 目 手 口', '大 小 赤 上', '犬 虫 町 村', '学 本 字 年')), trace('山')],
  kanji2: [...ladder('kanji2', hearLetters('雲 海 雪 星', '春 夏 秋 冬', '父 母 頭 顔', '馬 魚 黒 黄', '東 西 店 道', '歩 走 食 話')), trace('心')],
  // よむ on the left, はりを あわせる on the right.
  clock: [
    ...TIMES.flatMap(([hour, minute], i): GamePick[] => [
      { category: 'clock', level: LEVELS[i], clockMode: 'multipleChoice', preview: { kind: 'readClock', hour, minute } },
      { category: 'clock', level: LEVELS[i], clockMode: 'setTime', preview: { kind: 'setClock', hour, minute } },
    ]),
  ],
  // The same scene every time, so what tells them apart is how many rings there are and how small.
  spotDifference: ladder(
    'spotDifference',
    [
      ['palm', 'melon'],
      ['gull', 'dolphin', 'ball'],
      ['yacht', 'turtle', 'melon'],
      ['palm', 'yacht', 'turtle', 'crab'],
      ['palm', 'gull', 'yacht', 'turtle', 'crab'],
    ].map((differences) => ({ kind: 'spot', scene: 'beach', differences })),
  ),
  money: ladder('money', [
    { kind: 'money', amount: 10, coins: ['yen10'] },
    { kind: 'money', amount: 500, coins: ['yen500'] },
    { kind: 'money', amount: 60, coins: ['yen50', 'yen10'] },
    { kind: 'money', amount: 600, coins: ['yen500', 'yen100'] },
    { kind: 'money', amount: 160, coins: ['yen100', 'yen50', 'yen10'] },
  ]),
}

/** The category whose level 「つづき」 follows. */
export const MAIN_CATEGORY: Record<PickSubject, Category> = {
  addition: 'addition',
  subtraction: 'subtraction',
  english: 'englishSpelling',
  logic: 'logic',
  hiragana: 'hiragana',
  katakana: 'katakana',
  alphabet: 'alphabet',
  kanji: 'kanji',
  kanji2: 'kanji2',
  clock: 'clock',
  spotDifference: 'spotDifference',
  money: 'money',
  sudokuClassic: 'sudoku',
}

/** 「つづき」: the level the child is on. ろんり's levels are different kinds of puzzle rather
 * than a ladder, so there it is a kind not played yet (lowest ★ first), otherwise the one
 * played longest ago; すうどく takes no part. */
export function featuredPick(subject: PickSubject, progress: ProgressState): QuizPick {
  const main = MAIN_CATEGORY[subject]
  const picks = GAME_PICKS[subject].filter(isQuizPick).filter((p) => p.category === main)
  if (subject !== 'logic') return picks.find((p) => p.level === progress[main].level) ?? picks[0]
  const played = progress.logic.playedLevels ?? []
  return (
    picks.find((p) => !played.includes(p.level)) ??
    picks.reduce((oldest, p) => (played.indexOf(p.level) < played.indexOf(oldest.level) ? p : oldest))
  )
}
