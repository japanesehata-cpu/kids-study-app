import { existsSync } from 'node:fs'
import path from 'node:path'
import { expect, it } from 'vitest'
import { CATEGORY_META } from '../categoryMeta'
import { selfIntroCacheKey } from '../selfIntro'

const AUDIO_DIR = path.join(__dirname, '..', '..', '..', 'public', 'audio')

it('has a recording of every self-introduction', () => {
  // ずけい is hidden from the app and has no recording yet.
  const keys = CATEGORY_META.filter(({ category }) => category !== 'shapes').map(({ category }) => selfIntroCacheKey(category))
  expect(keys).toContain('self-intro-momo')
  expect(keys.filter((key) => !existsSync(path.join(AUDIO_DIR, `${key}.wav`)))).toEqual([])
})
