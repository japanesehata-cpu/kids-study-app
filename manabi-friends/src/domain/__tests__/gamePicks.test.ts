import { describe, expect, it } from 'vitest'
import { featuredPick, GAME_PICKS, type GamePick } from '../gamePicks'
import { applySetResult, createInitialProgress, getCategoryMaxLevel } from '../progress'
import { generateLogicQuestion, SYMBOL_SETS } from '../questionGenerators/logic'
import { generateMissingOperandQuestion } from '../questionGenerators/missingOperand'
import { generateSubtractionQuestion } from '../questionGenerators/subtraction'
import { generateSudokuQuestion } from '../questionGenerators/sudoku'
import type { AnswerRecord, Category, Level, LogicQuestion, ProgressState } from '../types'
import { getWordById } from '../wordBank'

const of = (subject: 'subtraction' | 'logic', category: Category, mode?: string) =>
  GAME_PICKS[subject].filter((p) => p.category === category && p.sudokuMode === mode)

const levels = (picks: GamePick[]) => picks.map((p) => p.level)
const allLevels = (category: Category) => Array.from({ length: getCategoryMaxLevel(category) }, (_, i) => i + 1)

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
  it('offers every level, so nothing that could be chosen before is lost', () => {
    expect(levels(of('subtraction', 'subtraction'))).toEqual(allLevels('subtraction'))
    expect(levels(of('subtraction', 'missingOperandSubtraction'))).toEqual(allLevels('missingOperandSubtraction'))
    expect(levels(of('logic', 'logic'))).toEqual(allLevels('logic'))
    expect(levels(of('logic', 'sudoku', 'mini'))).toEqual(allLevels('sudoku'))
    expect(of('logic', 'sudoku', 'classic')).toHaveLength(1)
  })

  it('shows only subtractions its level really asks', () => {
    for (const { category, level, preview } of GAME_PICKS.subtraction) {
      if (preview.kind !== 'minus' && preview.kind !== 'missing') throw new Error(preview.kind)
      const asked = Array.from({ length: 5000 }, () =>
        category === 'subtraction'
          ? generateSubtractionQuestion(level)
          : generateMissingOperandQuestion(level, 'subtraction'),
      )
      expect(asked.some((q) => q.operandA === preview.a && q.operandB === preview.b)).toBe(true)
      if (preview.kind === 'minus') expect(asked[0].showVisual).toBe(preview.apples)
    }
  })

  it('shows the kind of puzzle each ろんり level really asks', () => {
    for (const { level, preview } of of('logic', 'logic')) {
      expect((generateLogicQuestion(level) as LogicQuestion).kind).toBe(preview.kind)
    }
  })

  it('odd-one-out pictures have exactly one that differs, by category at ★1 and by group at ★2', () => {
    for (const { level, preview } of of('logic', 'logic').slice(0, 2)) {
      if (preview.kind !== 'oddOneOut') throw new Error(preview.kind)
      const group = (id: string) => (level === 1 ? getWordById(id).category : getWordById(id).subgroup)
      const others = preview.words.filter((id) => id !== preview.odd)
      expect(new Set(others.map(group)).size).toBe(1)
      expect(group(others[0])).toBeDefined()
      expect(group(preview.odd)).not.toBe(group(others[0]))
    }
  })

  it('the pattern picture uses one of the real symbol sets', () => {
    const { preview } = of('logic', 'logic')[2]
    if (preview.kind !== 'pattern') throw new Error(preview.kind)
    expect(SYMBOL_SETS.some((set) => preview.symbols.every((s) => set.includes(s)))).toBe(true)
  })

  it('mini すうどく pictures have as many blanks as the level', () => {
    for (const { level, preview } of of('logic', 'sudoku', 'mini')) {
      if (preview.kind !== 'miniSudoku') throw new Error(preview.kind)
      const blanks = (grid: unknown[][]) => grid.flat().filter((v) => v === null).length
      expect(blanks(preview.grid)).toBe(blanks(generateSudokuQuestion(level, 'mini').grid))
    }
  })
})

describe('featuredPick', () => {
  it('ひきざん: the level the child is on', () => {
    const progress = createInitialProgress()
    expect(featuredPick('subtraction', progress).level).toBe(1)
    progress.subtraction.level = 4
    expect(featuredPick('subtraction', progress)).toMatchObject({ category: 'subtraction', level: 4 })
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
