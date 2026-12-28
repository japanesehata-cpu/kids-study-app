import { describe, expect, it } from 'vitest'
import { featuredPick, GAME_PICKS, isQuizPick, type PickSubject, type PreviewSpec, type QuizPick } from '../gamePicks'
import { getHiraganaById } from '../hiraganaBank'
import { getKanjiById } from '../kanjiBank'
import { getKatakanaById } from '../katakanaBank'
import { getCoinById } from '../moneyBank'
import { applySetResult, createInitialProgress, getCategoryMaxLevel } from '../progress'
import { generateAdditionQuestion } from '../questionGenerators/addition'
import { generateAlphabetQuestion } from '../questionGenerators/alphabet'
import { generateClockQuestion } from '../questionGenerators/clock'
import { generateEnglishListeningQuestion, generateEnglishSpellingQuestion } from '../questionGenerators/englishWords'
import { generateHiraganaQuestion } from '../questionGenerators/hiragana'
import { generateKanjiQuestion } from '../questionGenerators/kanji'
import { generateKatakanaQuestion } from '../questionGenerators/katakana'
import { generateLogicQuestion, SYMBOL_SETS } from '../questionGenerators/logic'
import { generateMissingOperandQuestion } from '../questionGenerators/missingOperand'
import { generateMoneyQuestion } from '../questionGenerators/money'
import { distance, generateSpotDifferenceQuestion, MIN_DISTANCE } from '../questionGenerators/spotDifference'
import { generateSubtractionQuestion } from '../questionGenerators/subtraction'
import { generateSudokuQuestion } from '../questionGenerators/sudoku'
import { SPOT_PICTURES } from '../spotPictures'
import type { AnswerRecord, ArithmeticQuestion, Category, Level, LogicQuestion, ProgressState } from '../types'
import { getWordById } from '../wordBank'

const SUBJECTS = Object.keys(GAME_PICKS) as PickSubject[]
const quizPicks = (subject: PickSubject) => GAME_PICKS[subject].filter(isQuizPick)
const of = (subject: PickSubject, category: Category, mode?: string) =>
  quizPicks(subject).filter((p) => p.category === category && (p.sudokuMode ?? p.clockMode) === mode)

const levels = (picks: QuizPick[]) => picks.map((p) => p.level)
const allLevels = (category: Category) => Array.from({ length: getCategoryMaxLevel(category) }, (_, i) => i + 1)

/** Every pick with one kind of picture, with that picture's own fields. */
function withPreview<K extends PreviewSpec['kind']>(kind: K) {
  return SUBJECTS.flatMap(quizPicks).flatMap((pick) =>
    pick.preview.kind === kind ? [{ ...pick, preview: pick.preview as Extract<PreviewSpec, { kind: K }> }] : [],
  )
}

const sample = <T>(times: number, make: () => T) => Array.from({ length: times }, make)

function playLogic(progress: ProgressState, level: Level): ProgressState {
  const question = generateLogicQuestion(level)
  const answer: AnswerRecord = {
    questionId: question.id,
    category: 'logic',
    subSkill: question.subSkill,
    correct: false,
    question,
  }
  return applySetResult('logic', level, progress, [answer]).progress
}

describe('GAME_PICKS', () => {
  it('offers every level of every category and mode, so nothing that could be chosen before is lost', () => {
    const offered: [PickSubject, Category, string?][] = [
      ['addition', 'addition'],
      ['addition', 'missingOperandAddition'],
      ['subtraction', 'subtraction'],
      ['subtraction', 'missingOperandSubtraction'],
      ['english', 'englishSpelling'],
      ['english', 'englishListening'],
      ['english', 'englishSentence'],
      ['logic', 'logic'],
      ['logic', 'sudoku', 'mini'],
      ['sudokuClassic', 'sudoku', 'classic'],
      ['hiragana', 'hiragana'],
      ['katakana', 'katakana'],
      ['alphabet', 'alphabet'],
      ['kanji', 'kanji'],
      ['kanji2', 'kanji2'],
      ['clock', 'clock', 'multipleChoice'],
      ['clock', 'clock', 'setTime'],
      ['spotDifference', 'spotDifference'],
      ['money', 'money'],
    ]
    for (const [subject, category, mode] of offered) {
      expect(levels(of(subject, category, mode)), `${subject} ${category} ${mode ?? ''}`).toEqual(allLevels(category))
    }
    expect(SUBJECTS.flatMap(quizPicks)).toHaveLength(offered.reduce((n, [, category]) => n + allLevels(category).length, 0))
    const opens = (subject: PickSubject) => GAME_PICKS[subject].flatMap((p) => (isQuizPick(p) ? [] : p.open))
    for (const script of ['hiragana', 'katakana', 'alphabet'] as const) expect(opens(script)).toEqual(['trace', 'write'])
    for (const subject of ['english', 'kanji', 'kanji2'] as const) expect(opens(subject)).toEqual(['trace'])
    expect(opens('logic')).toEqual(['sudokuClassic'])
  })

  it('shows only calculations its level really asks', () => {
    const generate: Partial<Record<Category, (level: Level) => ArithmeticQuestion>> = {
      addition: generateAdditionQuestion,
      subtraction: generateSubtractionQuestion,
      missingOperandAddition: (level) => generateMissingOperandQuestion(level, 'addition'),
      missingOperandSubtraction: (level) => generateMissingOperandQuestion(level, 'subtraction'),
    }
    const picks = [...withPreview('sum'), ...withPreview('missing')]
    expect(picks).toHaveLength(16)
    for (const { category, level, preview } of picks) {
      const asked = sample(5000, () => generate[category]!(level))
      expect(asked.some((q) => q.operandA === preview.a && q.operandB === preview.b), `${category} ${level}`).toBe(true)
      expect(preview.operator).toBe(asked[0].operator === 'addition' ? '+' : '−')
      if (preview.kind === 'sum') expect(asked[0].showVisual).toBe(preview.apples)
    }
  })

  it('shows only letters and kanji its level really asks', () => {
    const picks = [...withPreview('hearLetter')]
    expect(picks).toHaveLength(4 + 5 + 2 + 6 + 6)
    for (const { category, level, preview } of picks) {
      const asked = new Set(
        sample(6000, () => {
          if (category === 'hiragana') return getHiraganaById(generateHiraganaQuestion(level).charId).char
          if (category === 'katakana') return getKatakanaById(generateKatakanaQuestion(level).charId).char
          if (category === 'alphabet') return generateAlphabetQuestion(level).answerChar
          return getKanjiById(generateKanjiQuestion(level, category === 'kanji2' ? 2 : 1).charId).char
        }),
      )
      expect(preview.letters.filter((letter) => !asked.has(letter)), `${category} ${level}`).toEqual([])
    }
    expect(withPreview('matchCase').map((p) => generateAlphabetQuestion(p.level).kind)).toEqual(['caseMatch'])
  })

  it('shows only words its level really asks', () => {
    for (const [picks, generate] of [
      [withPreview('readWord'), generateEnglishSpellingQuestion],
      [withPreview('hearWord'), generateEnglishListeningQuestion],
    ] as const) {
      for (const { level, preview } of picks) {
        const asked = new Set(sample(8000, () => generate(level).wordId))
        expect(asked.has(preview.word), `${preview.word} ${level}`).toBe(true)
      }
    }
    for (const { preview } of withPreview('readWord')) expect(getWordById(preview.word).word).toBe(preview.label)
  })

  it('shows only times its level really asks', () => {
    const picks = quizPicks('clock')
    expect(picks).toHaveLength(6)
    for (const { level, clockMode, preview } of picks) {
      if (preview.kind !== 'readClock' && preview.kind !== 'setClock') throw new Error(preview.kind)
      expect(clockMode).toBe(preview.kind === 'setClock' ? 'setTime' : 'multipleChoice')
      expect(sample(200, () => generateClockQuestion(level, clockMode).minute)).toContain(preview.minute)
    }
  })

  it('まちがいさがし: as many differences as the level has, all of them possible together', () => {
    for (const { level, preview } of withPreview('spot')) {
      const picture = SPOT_PICTURES.find((p) => p.id === preview.scene)!
      const asked = sample(500, () => generateSpotDifferenceQuestion(level, picture).differences)
      expect(preview.differences).toHaveLength(asked[0].length)
      expect(preview.differences.filter((id) => !asked.flat().includes(id))).toEqual([])
      const shown = preview.differences.map((id) => picture.changes.find((c) => c.id === id)!)
      for (const a of shown) for (const b of shown) if (a !== b) expect(distance(a, b)).toBeGreaterThanOrEqual(MIN_DISTANCE)
    }
  })

  it('おかね: an amount the level really asks, and coins that make it', () => {
    for (const { level, preview } of withPreview('money')) {
      const asked = sample(3000, () => generateMoneyQuestion(level))
      expect(asked.some((q) => q.targetAmount === preview.amount)).toBe(true)
      expect(preview.coins.filter((id) => !asked[0].paletteCoinIds.includes(id))).toEqual([])
      expect(preview.coins.reduce((sum, id) => sum + getCoinById(id).value, 0)).toBe(preview.amount)
    }
  })

  it('shows the kind of puzzle each ろんり level really asks', () => {
    for (const { level, preview } of of('logic', 'logic')) {
      expect((generateLogicQuestion(level) as LogicQuestion).kind).toBe(preview.kind)
    }
  })

  it('odd-one-out pictures have exactly one that differs, by category at ★1 and by group at ★2', () => {
    for (const { level, preview } of withPreview('oddOneOut')) {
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

  it('すうどく pictures are correct boards with as many blanks as the level', () => {
    const blanks = (grid: unknown[][]) => grid.flat().filter((v) => v === null).length
    const boards = [...withPreview('miniSudoku'), ...withPreview('classicSudoku')]
    expect(boards).toHaveLength(6)
    for (const { level, sudokuMode, preview } of boards) {
      expect(blanks(preview.grid)).toBe(blanks(generateSudokuQuestion(level, sudokuMode!).grid))
      const block = Math.sqrt(preview.grid.length)
      const seen = preview.grid.flatMap((row, r) =>
        row.flatMap((v, c) => (v === null ? [] : [`r${r} ${v}`, `c${c} ${v}`, `b${Math.floor(r / block)},${Math.floor(c / block)} ${v}`])),
      )
      expect(new Set(seen).size).toBe(seen.length)
    }
  })
})

describe('featuredPick', () => {
  it('the level the child is on, in every subject but ろんり', () => {
    for (const subject of SUBJECTS.filter((s) => s !== 'logic')) {
      const progress = createInitialProgress()
      const { category } = featuredPick(subject, progress)
      expect(featuredPick(subject, progress).level).toBe(1)
      progress[category].level = 3
      expect(featuredPick(subject, progress), subject).toMatchObject({ category, level: 3 })
    }
  })

  it('ろんり: goes through the kinds not played yet, then the one played longest ago', () => {
    let progress = createInitialProgress()
    const seen: number[] = []
    for (let i = 0; i < 7; i++) {
      const pick = featuredPick('logic', progress)
      expect(pick.category).toBe('logic')
      seen.push(pick.level)
      progress = playLogic(progress, pick.level)
    }
    expect(seen).toEqual([1, 2, 3, 4, 5, 1, 2])
  })

  it('ろんり: a kind the child picked themselves is not offered again right away', () => {
    let progress = playLogic(createInitialProgress(), 3)
    expect(featuredPick('logic', progress).level).toBe(1)
    for (const level of [1, 2, 4, 5, 3] as Level[]) progress = playLogic(progress, level)
    expect(progress.logic.playedLevels).toEqual([1, 2, 4, 5, 3])
    expect(featuredPick('logic', progress).level).toBe(1)
  })

  it('works with progress saved before playedLevels existed', () => {
    const progress = createInitialProgress()
    delete progress.logic.playedLevels
    expect(featuredPick('logic', progress).level).toBe(1)
  })
})
