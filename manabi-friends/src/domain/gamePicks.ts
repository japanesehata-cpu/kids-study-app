import type { DictionaryKey } from '../i18n/dictionary'
import type { Category, Level, LevelTrack } from './types'
import type { ClockMode } from './questionGenerators/clock'
import type { SudokuMode } from './questionGenerators/sudoku'

/** How hard, as the child chooses it: 1 is 3・4さい, 2 is 5・6さい, 3 is 7・8さい. */
export type Age = 1 | 2 | 3
export const AGES: Age[] = [1, 2, 3]
export const DEFAULT_AGE: Age = 2

/** Home's cards. */
export type Card =
  | 'addition'
  | 'subtraction'
  | 'english'
  | 'logic'
  | 'moji'
  | 'kanji'
  | 'clock'
  | 'spotDifference'
  | 'counting'
  | 'money'

/** The category whose colors, mascot and self-introduction a card wears. */
export const CARD_CATEGORY: Record<Card, Category> = {
  addition: 'addition',
  subtraction: 'subtraction',
  english: 'englishSpelling',
  logic: 'logic',
  moji: 'hiragana',
  kanji: 'kanji',
  clock: 'clock',
  spotDifference: 'spotDifference',
  counting: 'counting',
  money: 'money',
}

export const CARDS = Object.keys(CARD_CATEGORY) as Card[]

/** The cards that gather several categories, whose own names would each be only a part. */
export const CARD_LABEL: Partial<Record<Card, DictionaryKey>> = { english: 'categoryEnglish', moji: 'categoryMoji' }

/** A small picture of a question the game really asks — data only, drawn by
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
  | { kind: 'hearLetters'; letters: string[] }
  | { kind: 'hearLetter' | 'traceLetter' | 'writeLetter'; letter: string }
  | { kind: 'trace'; text: string }
  | { kind: 'readClock' | 'setClock'; hour: number; minute: number }

export interface QuizGame {
  category: Category
  /** The easiest and hardest ★ this game uses at this age; it moves between them on its own. */
  levels: [min: Level, max: Level]
  clockMode?: ClockMode
  sudokuMode?: SudokuMode
  labelKey: DictionaryKey
  /** Absent only on cards with one game at every age, which start without 見本選び. */
  preview?: PreviewSpec
}

/** なぞる or かく: opens a practice screen instead of a quiz. */
export interface PracticeGame {
  practice: 'trace' | 'write'
  script: 'hiragana' | 'katakana' | 'alphabet' | 'kanji' | 'kanji2' | 'word'
  labelKey: DictionaryKey
  preview: PreviewSpec
}

export type Game = QuizGame | PracticeGame

export const isQuizGame = (game: Game): game is QuizGame => 'category' in game

const MINI_SOLUTION = [
  [0, 1, 2, 3],
  [2, 3, 0, 1],
  [1, 0, 3, 2],
  [3, 2, 1, 0],
]

/** `mask` marks the blanks with a dot, one string per row. */
const miniGrid = (mask: string[]) => MINI_SOLUTION.map((row, r) => row.map((v, c) => (mask[r][c] === '.' ? null : v)))

/** A finished 9×9 board with `blanks` cells emptied, spread evenly over it. */
function classicGrid(blanks: number): (number | null)[][] {
  const empty = new Set(Array.from({ length: blanks }, (_, i) => (i * 32 + 4) % 81))
  return Array.from({ length: 9 }, (_, r) =>
    Array.from({ length: 9 }, (_, c) => (empty.has(r * 9 + c) ? null : ((r * 3 + Math.floor(r / 3) + c) % 9) + 1)),
  )
}

const quiz = (
  category: Category,
  levels: [Level, Level],
  labelKey: DictionaryKey,
  preview?: PreviewSpec,
  mode: Pick<QuizGame, 'clockMode' | 'sudokuMode'> = {},
): QuizGame => ({ category, levels, labelKey, preview, ...mode })

const calculate = (operator: '+' | '−', levels: [Level, Level], a: number, b: number, apples: boolean) =>
  quiz(operator === '+' ? 'addition' : 'subtraction', levels, 'gameCalculate', { kind: 'sum', operator, a, b, apples })

const missing = (operator: '+' | '−', levels: [Level, Level], a: number, b: number) =>
  quiz(operator === '+' ? 'missingOperandAddition' : 'missingOperandSubtraction', levels, 'missingOperandButton', {
    kind: 'missing',
    operator,
    a,
    b,
  })

const hearWord = (levels: [Level, Level], word: string) =>
  quiz('englishListening', levels, 'gameListen', { kind: 'hearWord', word })
const readWord = (levels: [Level, Level], word: string) =>
  quiz('englishSpelling', levels, 'gameRead', { kind: 'readWord', word, label: word })
const traceWord: PracticeGame = { practice: 'trace', script: 'word', labelKey: 'handwritingLevel1Label', preview: { kind: 'trace', text: 'cat' } }
const sentence = quiz('englishSentence', [1, 1], 'englishEntrySentenceLabel', {
  kind: 'hearSentence',
  colors: ['#ff5f5f', '#5f9bff', '#ffd166'],
})

const oddOneOut = (levels: [Level, Level], words: string[], odd: string) =>
  quiz('logic', levels, 'gameOddOneOut', { kind: 'oddOneOut', words, odd })
const pattern = quiz('logic', [3, 3], 'gamePattern', { kind: 'pattern', symbols: ['🔴', '🔵', '🟡', '🔴', '🔵'] })
const compare = quiz('logic', [4, 4], 'gameCompare', { kind: 'compare', numbers: [3, 12, 7, 5] })
const opposite = quiz('logic', [5, 5], 'gameOpposite', { kind: 'opposite', word: 'elephant' })
const miniSudoku = (levels: [Level, Level], mask: string[]) =>
  quiz('sudoku', levels, 'sudokuButton', { kind: 'miniSudoku', grid: miniGrid(mask) }, { sudokuMode: 'mini' })

type Script = 'hiragana' | 'katakana' | 'alphabet'
const hearLetter = (script: Script, levels: [Level, Level], letter: string) =>
  quiz(script, levels, 'gameListen', { kind: 'hearLetter', letter })
const traceLetter = (script: Script, letter: string): PracticeGame => ({
  practice: 'trace',
  script,
  labelKey: 'handwritingLevel1Label',
  preview: { kind: 'traceLetter', letter },
})
const writeLetter = (script: Script, letter: string): PracticeGame => ({
  practice: 'write',
  script,
  labelKey: 'gameWrite',
  preview: { kind: 'writeLetter', letter },
})

/** The nine of もじ from 5・6さい on: one row per activity, one column per script. */
const allScripts = (hiragana: QuizGame, katakana: QuizGame, alphabet: QuizGame): Game[] => [
  hiragana,
  katakana,
  alphabet,
  traceLetter('hiragana', 'あ'),
  traceLetter('katakana', 'ア'),
  traceLetter('alphabet', 'Aa'),
  writeLetter('hiragana', 'あ'),
  writeLetter('katakana', 'ア'),
  writeLetter('alphabet', 'Aa'),
]

const hearKanji = (category: 'kanji' | 'kanji2', levels: [Level, Level], letters: string) =>
  quiz(category, levels, 'gameListen', { kind: 'hearLetters', letters: [...letters] })
const traceKanji = (script: 'kanji' | 'kanji2', text: string): PracticeGame => ({
  practice: 'trace',
  script,
  labelKey: 'handwritingLevel1Label',
  preview: { kind: 'trace', text },
})

const readClock = (levels: [Level, Level], hour: number, minute: number) =>
  quiz('clock', levels, 'gameRead', { kind: 'readClock', hour, minute }, { clockMode: 'multipleChoice' })
const setClock = (levels: [Level, Level], hour: number, minute: number) =>
  quiz('clock', levels, 'clockModeSetTimeLabel', { kind: 'setClock', hour, minute }, { clockMode: 'setTime' })

/** What each card offers at each age, in a fixed order (the table in
 * docs/functional-design.md 3.2). A game too early for an age is simply not there. */
export const GAMES: Record<Card, Record<Age, Game[]>> = {
  addition: {
    1: [calculate('+', [1, 2], 2, 1, true)],
    2: [calculate('+', [2, 4], 4, 3, true), missing('+', [1, 1], 5, 4)],
    3: [calculate('+', [4, 6], 16, 8, false), missing('+', [1, 2], 30, 20)],
  },
  subtraction: {
    1: [calculate('−', [1, 2], 5, 2, true)],
    2: [calculate('−', [2, 4], 8, 3, true), missing('−', [1, 1], 8, 3)],
    3: [calculate('−', [4, 6], 24, 8, false), missing('−', [1, 2], 50, 20)],
  },
  english: {
    1: [hearWord([1, 2], 'cat')],
    2: [hearWord([1, 3], 'panda'), readWord([1, 3], 'cat'), traceWord, sentence],
    3: [hearWord([3, 5], 'strawberry'), readWord([3, 5], 'penguin'), traceWord, sentence],
  },
  logic: {
    1: [oddOneOut([1, 1], ['dog', 'cat', 'banana', 'rabbit'], 'banana'), pattern],
    2: [
      oddOneOut([1, 2], ['dog', 'cat', 'banana', 'rabbit'], 'banana'),
      pattern,
      compare,
      opposite,
      miniSudoku([1, 2], ['#.##', '##.#', '.##.', '#.##']),
    ],
    3: [
      oddOneOut([2, 2], ['apple', 'carrot', 'grape', 'peach'], 'carrot'),
      pattern,
      compare,
      opposite,
      miniSudoku([2, 3], ['.#..', '#..#', '..#.', '.#.#']),
      quiz('sudoku', [1, 3], 'gameSudokuClassic', { kind: 'classicSudoku', grid: classicGrid(43) }, { sudokuMode: 'classic' }),
    ],
  },
  moji: {
    1: [hearLetter('hiragana', [1, 2], 'あ'), traceLetter('hiragana', 'あ')],
    2: allScripts(hearLetter('hiragana', [2, 4], 'あ'), hearLetter('katakana', [1, 3], 'ア'), hearLetter('alphabet', [1, 2], 'A')),
    3: allScripts(hearLetter('hiragana', [4, 4], 'きゃ'), hearLetter('katakana', [3, 5], 'ア'), hearLetter('alphabet', [2, 3], 'a')),
  },
  kanji: {
    1: [hearKanji('kanji', [1, 1], '一二三十')],
    2: [hearKanji('kanji', [1, 6], '人目手口'), traceKanji('kanji', '山')],
    3: [hearKanji('kanji2', [1, 6], '春夏秋冬'), traceKanji('kanji2', '心')],
  },
  clock: {
    1: [readClock([1, 1], 3, 0)],
    2: [readClock([1, 2], 6, 30), setClock([1, 2], 6, 30)],
    3: [readClock([2, 3], 9, 15), setClock([2, 3], 9, 15)],
  },
  spotDifference: {
    1: [quiz('spotDifference', [1, 2], 'categorySpotDifference')],
    2: [quiz('spotDifference', [2, 4], 'categorySpotDifference')],
    3: [quiz('spotDifference', [4, 5], 'categorySpotDifference')],
  },
  counting: {
    1: [quiz('counting', [1, 1], 'categoryCounting')],
    2: [quiz('counting', [2, 2], 'categoryCounting')],
    3: [quiz('counting', [3, 3], 'categoryCounting')],
  },
  money: {
    1: [quiz('money', [1, 1], 'categoryMoney')],
    2: [quiz('money', [1, 3], 'categoryMoney')],
    3: [quiz('money', [3, 5], 'categoryMoney')],
  },
}

/** The one quiz a card starts without 見本選び at this age, if it has nothing to choose. */
export function onlyGame(card: Card, age: Age): QuizGame | null {
  const [first, ...rest] = GAMES[card][age]
  return rest.length === 0 && isQuizGame(first) ? first : null
}

/** Where this game's own ★ at this age is remembered (progress.ts). ろんり's puzzles share a
 * category without being harder or easier than each other, so the ★ range is part of the name. */
export function trackOf(game: QuizGame, age: Age): LevelTrack {
  const [min, max] = game.levels
  return { key: [age, game.clockMode ?? game.sudokuMode ?? '', min, max].join(':'), min, max }
}
