import { existsSync } from 'node:fs'
import path from 'node:path'
import { expect, it } from 'vitest'
import { characterThemes } from '../../components/characters/characterThemes'
import {
  buildMoneyFailedFeedback,
  buildSpotDifferenceFailedFeedback,
  buildSudokuFailedFeedback,
  enumeratePraiseCacheEntries,
  praisePrefix,
  resultPrefix,
} from '../feedbackMessages'
import { HANDWRITING_PRAISE_JA } from '../handwritingPraise'
import { oppositeWordKey, oppositeWords } from '../oppositeBank'

const AUDIO_DIR = path.join(__dirname, '..', '..', '..', 'public', 'audio')

// ずけい is hidden from the app and has no recordings yet.
const characters = new Set(Object.values(characterThemes).map(({ id }) => id).filter((id) => id !== 'kaku'))

it('has a recording of every greeting and every line of praise', () => {
  expect(characters.size).toBe(10)
  const keys = [
    ...['morning', 'day', 'evening'].map((time) => `greeting-${time}`),
    ...[...characters].flatMap((id) => enumeratePraiseCacheEntries(id).map(({ cacheKey }) => cacheKey)),
    ...[characterThemes.hiragana.id, characterThemes.katakana.id, characterThemes.alphabet.id].flatMap((id) => HANDWRITING_PRAISE_JA.map((_, i) => `${praisePrefix(id)}-writing-${i}`)),
  ]
  expect(keys.filter((key) => !existsSync(path.join(AUDIO_DIR, `${key}.wav`)))).toEqual([])
})

it('has a recording of everything said when a board fails', () => {
  for (const build of [buildSpotDifferenceFailedFeedback, buildSudokuFailedFeedback, buildMoneyFailedFeedback]) {
    const keys = new Set(Array.from({ length: 200 }, () => build('ja').speech[0].cacheKey))
    expect(keys.size).toBe(3)
    expect([...keys].filter((key) => !existsSync(path.join(AUDIO_DIR, `${key}.wav`)))).toEqual([])
  }
})

it('has a recording of every result screen, in every character', () => {
  const keys = [...characters].flatMap((id) => [
    `${resultPrefix(id)}-title`,
    `${resultPrefix(id)}-levelup`,
    ...Array.from({ length: 6 }, (_, correct) => `${resultPrefix(id)}-score-5-${correct}`),
    ...[3, 4, 5].map((streak) => `${resultPrefix(id)}-beststreak-${streak}`),
  ])
  // A 9×9 すうどく is a set of one.
  keys.push('result-koko-score-1-0', 'result-koko-score-1-1')
  expect(keys.filter((key) => !existsSync(path.join(AUDIO_DIR, `${key}.wav`)))).toEqual([])
})

it('has a recording of every fixed question sentence and every はんたいことば word', () => {
  const keys = [
    'prompt-momo-missing',
    'prompt-sora-missing',
    'prompt-hana-look',
    'prompt-toki-clock',
    'prompt-peko-money',
    'prompt-mitsu-look',
    ...['pattern', 'oddoneout', 'compare-max', 'compare-min', 'sudoku', 'classic', 'opposite'].map((id) => `prompt-koko-${id}`),
    ...oppositeWords.map((word) => `word-koko-${oppositeWordKey(word)}`),
  ]
  expect(keys.filter((key) => !existsSync(path.join(AUDIO_DIR, `${key}.wav`)))).toEqual([])
})
