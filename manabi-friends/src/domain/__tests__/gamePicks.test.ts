import { describe, expect, it } from 'vitest'
import { AGES, CARDS, GAMES, isQuizGame, onlyGame, trackOf, type Card, type PreviewSpec, type QuizGame } from '../gamePicks'
import { getHiraganaById } from '../hiraganaBank'
import { getKanjiById } from '../kanjiBank'
import { getKatakanaById } from '../katakanaBank'
import { getCategoryMaxLevel } from '../progress'
import { generateAdditionQuestion } from '../questionGenerators/addition'
import { generateAlphabetQuestion } from '../questionGenerators/alphabet'
import { generateClockQuestion } from '../questionGenerators/clock'
import { generateEnglishListeningQuestion, generateEnglishSpellingQuestion } from '../questionGenerators/englishWords'
import { generateHiraganaQuestion } from '../questionGenerators/hiragana'
import { generateKanjiQuestion } from '../questionGenerators/kanji'
import { generateKatakanaQuestion } from '../questionGenerators/katakana'
import { generateLogicQuestion, SYMBOL_SETS } from '../questionGenerators/logic'
import { generateMissingOperandQuestion } from '../questionGenerators/missingOperand'
import { generateSubtractionQuestion } from '../questionGenerators/subtraction'
import { targetBlanks } from '../questionGenerators/sudoku'
import type { ArithmeticQuestion, Category, Level, LogicQuestion } from '../types'
import { getWordById } from '../wordBank'

const quizzes = CARDS.flatMap((card) => AGES.flatMap((age) => GAMES[card][age].filter(isQuizGame).map((game) => ({ card, age, game }))))
const levelsOf = ({ levels: [min, max] }: QuizGame) => Array.from({ length: max - min + 1 }, (_, i) => (min + i) as Level)

/** Every game with one kind of picture, with that picture's own fields. */
function withPreview<K extends PreviewSpec['kind']>(kind: K) {
  return quizzes.flatMap(({ game }) =>
    game.preview?.kind === kind ? [{ ...game, preview: game.preview as PreviewSpec & { kind: K } }] : [],
  )
}

const sample = <T>(times: number, make: () => T) => Array.from({ length: times }, make)

/** Everything a game can ask at any ★ it uses. */
const asks = <T>(game: QuizGame, times: number, make: (level: Level) => T) =>
  levelsOf(game).flatMap((level) => sample(times, () => make(level)))

/** Whether a game ever asks this, at any ★ it uses — stops at the first time it does, so the
 * many draws are only spent on a picture that is wrong. */
const everAsks = (game: QuizGame, times: number, isIt: (level: Level) => boolean) =>
  levelsOf(game).some((level) => {
    for (let i = 0; i < times; i++) if (isIt(level)) return true
    return false
  })

describe('GAMES', () => {
  it('gives every card something to play at every age', () => {
    for (const card of CARDS) for (const age of AGES) expect(GAMES[card][age].length, `${card} ${age}`).toBeGreaterThan(0)
  })

  it('uses only ★ the category has, never easier at an older age, and together all of them', () => {
    const used = new Map<string, Set<number>>()
    for (const { card, game } of quizzes) {
      const [min, max] = game.levels
      expect(min).toBeLessThanOrEqual(max)
      expect(max, `${card} ${game.category}`).toBeLessThanOrEqual(getCategoryMaxLevel(game.category))
      const key = `${game.category} ${game.clockMode ?? game.sudokuMode ?? ''}`
      used.set(key, new Set([...(used.get(key) ?? []), ...levelsOf(game)]))
    }
    for (const [key, levels] of used) {
      expect(levels.size, key).toBe(getCategoryMaxLevel(key.split(' ')[0] as Category))
    }
    for (const card of CARDS) {
      for (const age of [1, 2] as const) {
        for (const game of GAMES[card][age].filter(isQuizGame)) {
          const older = GAMES[card][(age + 1) as 2 | 3]
            .filter(isQuizGame)
            .find((g) => g.labelKey === game.labelKey && g.category === game.category)
          if (older) for (const end of [0, 1]) expect(older.levels[end], `${card} ${game.labelKey}`).toBeGreaterThanOrEqual(game.levels[end])
        }
      }
    }
  })

  it('has a picture wherever 見本選び can be shown, and no two games of an age under one name', () => {
    for (const card of CARDS) {
      const neverPicked = AGES.every((age) => onlyGame(card, age))
      for (const age of AGES) {
        const games = GAMES[card][age]
        if (!neverPicked) for (const game of games) expect(game.preview, `${card} ${age}`).toBeDefined()
        const names = games.map((g) => g.labelKey + (card === 'moji' ? (isQuizGame(g) ? g.category : g.script) : ''))
        expect(new Set(names).size, `${card} ${age}`).toBe(names.length)
      }
    }
  })

  it('starts right away only where there is one game: まちがいさがし・おかね・かぞえる at every age', () => {
    const direct = (age: 1 | 2 | 3) => CARDS.filter((card) => onlyGame(card, age))
    const always: Card[] = ['spotDifference', 'counting', 'money']
    expect(direct(1)).toEqual(['addition', 'subtraction', 'english', 'kanji', 'clock', ...always])
    expect(direct(2)).toEqual(always)
    expect(direct(3)).toEqual(always)
  })

  it('remembers every game of an age apart from the others in its category', () => {
    const keys = quizzes.map(({ age, game }) => `${game.category} ${trackOf(game, age).key}`)
    expect(new Set(keys).size).toBe(keys.length)
  })

  it('shows only calculations it really asks', () => {
    const generate: Partial<Record<Category, (level: Level) => ArithmeticQuestion>> = {
      addition: generateAdditionQuestion,
      subtraction: generateSubtractionQuestion,
      missingOperandAddition: (level) => generateMissingOperandQuestion(level, 'addition'),
      missingOperandSubtraction: (level) => generateMissingOperandQuestion(level, 'subtraction'),
    }
    const games = [...withPreview('sum'), ...withPreview('missing')]
    expect(games).toHaveLength(10)
    for (const game of games) {
      const { category, preview } = game
      const isIt = (q: ArithmeticQuestion) =>
        q.operandA === preview.a &&
        q.operandB === preview.b &&
        preview.operator === (q.operator === 'addition' ? '+' : '−') &&
        (preview.kind !== 'sum' || q.showVisual === preview.apples)
      expect(everAsks(game, 5000, (level) => isIt(generate[category]!(level))), `${category} ${preview.a} ${preview.b}`).toBe(true)
    }
  })

  it('shows only letters and kanji it really asks', () => {
    const games = [
      ...withPreview('hearLetters').map((g) => ({ ...g, letters: g.preview.letters })),
      ...withPreview('hearLetter').map((g) => ({ ...g, letters: [g.preview.letter] })),
    ]
    expect(games).toHaveLength(3 + 7)
    for (const game of games) {
      const { category, letters } = game
      const ask = (level: Level) => {
        if (category === 'hiragana') return getHiraganaById(generateHiraganaQuestion(level).charId).char
        if (category === 'katakana') return getKatakanaById(generateKatakanaQuestion(level).charId).char
        if (category === 'alphabet') return generateAlphabetQuestion(level).answerChar
        return getKanjiById(generateKanjiQuestion(level, category === 'kanji2' ? 2 : 1).charId).char
      }
      const never = letters.filter((letter) => !everAsks(game, 6000, (level) => ask(level) === letter))
      expect(never, `${category} ${game.levels}`).toEqual([])
    }
  })

  it('shows only words it really asks', () => {
    for (const [games, generate] of [
      [withPreview('readWord'), generateEnglishSpellingQuestion],
      [withPreview('hearWord'), generateEnglishListeningQuestion],
    ] as const) {
      for (const game of games) {
        const { word } = game.preview
        expect(everAsks(game, 8000, (level) => generate(level).wordId === word), `${word} ${game.levels}`).toBe(true)
      }
    }
    for (const { preview } of withPreview('readWord')) expect(getWordById(preview.word).word).toBe(preview.label)
  })

  it('shows only times it really asks', () => {
    const games = [...withPreview('readClock'), ...withPreview('setClock')]
    expect(games).toHaveLength(5)
    for (const game of games) {
      expect(game.clockMode).toBe(game.preview.kind === 'setClock' ? 'setTime' : 'multipleChoice')
      expect(asks(game, 200, (level) => generateClockQuestion(level, game.clockMode).minute)).toContain(game.preview.minute)
    }
  })

  it('shows the kind of puzzle each ろんり game really asks', () => {
    for (const { game } of quizzes.filter(({ game }) => game.category === 'logic')) {
      const kinds = asks(game, 1, (level) => (generateLogicQuestion(level) as LogicQuestion).kind)
      expect(new Set(kinds)).toEqual(new Set([game.preview!.kind]))
    }
  })

  it('odd-one-out pictures have exactly one that differs, by category at ★1 and by group at ★2', () => {
    for (const { levels: [level], preview } of withPreview('oddOneOut')) {
      const group = (id: string) => (level === 1 ? getWordById(id).category : getWordById(id).subgroup)
      const others = preview.words.filter((id) => id !== preview.odd)
      expect(new Set(others.map(group)).size).toBe(1)
      expect(group(others[0])).toBeDefined()
      expect(group(preview.odd)).not.toBe(group(others[0]))
    }
  })

  it('the pattern picture uses one of the real symbol sets', () => {
    for (const { preview } of withPreview('pattern')) {
      expect(SYMBOL_SETS.some((set) => preview.symbols.every((s) => set.includes(s)))).toBe(true)
    }
  })

  it('すうどく pictures are correct boards with as many blanks as one of its ★', () => {
    const blanks = (grid: unknown[][]) => grid.flat().filter((v) => v === null).length
    const boards = [...withPreview('miniSudoku'), ...withPreview('classicSudoku')]
    expect(boards).toHaveLength(3)
    for (const game of boards) {
      const { sudokuMode, preview } = game
      expect(levelsOf(game).map((level) => targetBlanks(level, sudokuMode!))).toContain(blanks(preview.grid))
      const block = Math.sqrt(preview.grid.length)
      const seen = preview.grid.flatMap((row, r) =>
        row.flatMap((v, c) => (v === null ? [] : [`r${r} ${v}`, `c${c} ${v}`, `b${Math.floor(r / block)},${Math.floor(c / block)} ${v}`])),
      )
      expect(new Set(seen).size).toBe(seen.length)
    }
  })
})
