import { expect, it } from 'vitest'
import type { Word } from '../board'
import { pointsFor } from '../score'

const word = (animal: Word['animal'], lang: Word['lang']): Word => ({ animal, lang, path: [], found: false })

it('is worth more the longer a row without help gets', () => {
  const points = [0, 1, 2, 3, 4, 9].map((run) => pointsFor(word('cat', 'ja'), {}, run, false))
  expect(points).toEqual([20, 30, 40, 50, 50, 50])
  expect(pointsFor(word('cat', 'ja'), {}, 3, true)).toBe(10)
})

it('adds ten for every English letter the card hides', () => {
  const found = (en: number) => pointsFor(word('cat', 'en'), { cat: { ja: 1, en } }, 0, false)
  expect([0, 1, 2, 3, 8].map(found)).toEqual([20, 30, 40, 50, 50])
  expect(pointsFor(word('cat', 'en'), { cat: { ja: 1, en: 3 } }, 0, true)).toBe(10)
})
