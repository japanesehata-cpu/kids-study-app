import { describe, expect, it } from 'vitest'
import { praisePrefix } from '../feedbackMessages'
import { HANDWRITING_PRAISE_JA, pickHandwritingPraise } from '../handwritingPraise'

describe('pickHandwritingPraise', () => {
  it('always returns one of the ja pool lines with the cache key of that character, in ja', () => {
    for (const character of ['yui', 'peko']) {
      for (let i = 0; i < 30; i++) {
        const { text, cacheKey } = pickHandwritingPraise('ja', character)
        const idx = HANDWRITING_PRAISE_JA.indexOf(text)
        expect(idx).toBeGreaterThanOrEqual(0)
        expect(cacheKey).toBe(`${praisePrefix(character)}-writing-${idx}`)
      }
    }
  })

  it('never sets a cache key in en (no English cache tier for this)', () => {
    for (let i = 0; i < 10; i++) {
      const { cacheKey } = pickHandwritingPraise('en', 'yui')
      expect(cacheKey).toBeUndefined()
    }
  })
})
