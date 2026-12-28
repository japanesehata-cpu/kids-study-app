import { existsSync } from 'node:fs'
import path from 'node:path'
import { expect, it } from 'vitest'
import { characterThemes } from '../../components/characters/characterThemes'
import { enumeratePraiseCacheEntries, praisePrefix } from '../feedbackMessages'
import { HANDWRITING_PRAISE_JA } from '../handwritingPraise'

const AUDIO_DIR = path.join(__dirname, '..', '..', '..', 'public', 'audio')

it('has a recording of every greeting and every line of praise', () => {
  // ずけい is hidden from the app and has no recordings yet.
  const characters = new Set(Object.values(characterThemes).map(({ id }) => id).filter((id) => id !== 'kaku'))
  expect(characters.size).toBe(10)
  const keys = [
    ...['morning', 'day', 'evening'].map((time) => `greeting-${time}`),
    ...[...characters].flatMap((id) => enumeratePraiseCacheEntries(id).map(({ cacheKey }) => cacheKey)),
    ...[characterThemes.hiragana.id, characterThemes.katakana.id, characterThemes.alphabet.id].flatMap((id) => HANDWRITING_PRAISE_JA.map((_, i) => `${praisePrefix(id)}-writing-${i}`)),
  ]
  expect(keys.filter((key) => !existsSync(path.join(AUDIO_DIR, `${key}.wav`)))).toEqual([])
})
