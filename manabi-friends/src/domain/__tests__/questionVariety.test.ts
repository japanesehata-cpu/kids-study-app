import { describe, expect, it } from 'vitest'
import { applySetResult, createInitialProgress, generateQuestionSet, recencyKey, rememberAsked } from '../progress'
import { generateAdditionQuestion } from '../questionGenerators/addition'
import { generateSubtractionQuestion } from '../questionGenerators/subtraction'
import { generateMissingOperandQuestion } from '../questionGenerators/missingOperand'
import { generateMoneyQuestion } from '../questionGenerators/money'
import { SPOT_PICTURES } from '../spotPictures'
import type { Category, Level, Question } from '../types'

/** Ratio of the most-frequent problem's count to the average — 1.0 is perfectly even. */
function maxOverMean(draw: () => string, draws: number): number {
  const freq = new Map<string, number>()
  for (let i = 0; i < draws; i++) {
    const k = draw()
    freq.set(k, (freq.get(k) ?? 0) + 1)
  }
  const counts = [...freq.values()]
  return Math.max(...counts) / (draws / counts.length)
}

const pair = (q: Question) => ('operandA' in q ? `${q.operandA},${q.operandB}` : '')

describe('every distinct problem is equally likely', () => {
  // Before: sum-then-split made e.g. たしざん★5's 10+10 come up ~3.5x as often as average.
  it.each([
    ['たしざん★4', () => pair(generateAdditionQuestion(4))],
    ['たしざん★5', () => pair(generateAdditionQuestion(5))],
    ['ひきざん★5', () => pair(generateSubtractionQuestion(5))],
    ['□のけいさん(たしざん)★1', () => pair(generateMissingOperandQuestion(1, 'addition'))],
    ['□のけいさん(ひきざん)★2', () => pair(generateMissingOperandQuestion(2, 'subtraction'))],
    ['おかね★5', () => String(generateMoneyQuestion(5).targetAmount)],
  ])('%s', (_label, draw) => {
    expect(maxOverMean(draw, 12000)).toBeLessThan(1.35)
  })
})

describe('consecutive rounds avoid repeating recent questions', () => {
  function playRounds(category: Category, level: Level, rounds: number): string[][] {
    let progress = createInitialProgress()
    const sets: string[][] = []
    for (let r = 0; r < rounds; r++) {
      const set = generateQuestionSet(category, level, [], 5, undefined, undefined, progress[category].recent)
      sets.push(set.map(recencyKey))
      // Every answer correct, so nothing enters the (intentional) review queue.
      progress = set.reduce((p, q) => rememberAsked(q, p), progress)
      const answers = set.map((q) => ({ questionId: q.id, category, subSkill: q.subSkill, correct: true, question: q }))
      progress = applySetResult(category, level, progress, answers, { key: '2', min: level, max: level }).progress
    }
    return sets
  }

  it.each([
    ['kanji', 2],
    ['hiragana', 1],
    ['clock', 2],
    ['addition', 3],
  ] as [Category, Level][])('%s ★%i: no question repeats in the very next round', (category, level) => {
    const sets = playRounds(category, level, 30)
    for (let i = 1; i < sets.length; i++) {
      const prev = new Set(sets[i - 1])
      expect(sets[i].filter((k) => prev.has(k)), `round ${i}`).toEqual([])
    }
  })

  it('remembers each question asked, once, the latest last, and at most 40', () => {
    let progress = createInitialProgress()
    const set = generateQuestionSet('kanji', 1, [], 5)
    for (const q of [...set, set[0]]) progress = rememberAsked(q, progress)
    expect(progress.kanji.recent).toEqual([...set.slice(1), set[0]].map(recencyKey))
    for (let i = 0; i < 12; i++) for (const q of generateQuestionSet('kanji', 6, [], 5)) progress = rememberAsked(q, progress)
    expect(progress.kanji.recent!.length).toBeLessThanOrEqual(40)
  })
})

describe('まちがいさがし shows every scene equally often', () => {
  it('each once before any comes back, whatever is missed and however many rounds are left halfway', () => {
    for (let trial = 0; trial < 20; trial++) {
      let progress = createInitialProgress()
      const shown: string[] = []
      while (shown.length < SPOT_PICTURES.length * 3) {
        const level = (1 + (shown.length % 5)) as Level
        const { reviewQueue, recent } = progress.spotDifference
        const set = generateQuestionSet('spotDifference', level, reviewQueue, 5, undefined, undefined, recent)
        const seen = Math.random() < 0.3 ? set.slice(0, 2) : set
        for (const q of seen) {
          if (q.category === 'spotDifference') shown.push(q.scene)
          progress = rememberAsked(q, progress)
        }
        if (seen.length < set.length) continue
        const answers = set.map((q) => ({ questionId: q.id, category: 'spotDifference' as const, subSkill: q.subSkill, correct: Math.random() < 0.5, question: q }))
        progress = applySetResult('spotDifference', level, progress, answers, { key: '2', min: level, max: level }).progress
      }
      for (const start of [0, 1, 2].map((n) => n * SPOT_PICTURES.length)) {
        expect(new Set(shown.slice(start, start + SPOT_PICTURES.length)).size).toBe(SPOT_PICTURES.length)
      }
    }
  })
})
