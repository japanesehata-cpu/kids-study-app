import { expect, it } from 'vitest'
import { seeded } from '../../lib/__tests__/seeded'
import { ANIMALS, AREAS, animalsIn, isOpen, nameOf, type Finds } from '../animals'
import { isClear } from '../board'
import { kindAfter, makeRound, shownLetters } from '../round'

const all = (count: number): Finds => Object.fromEntries(ANIMALS.map((a) => [a, { ja: count, en: count }]))

it('begins with the cat and the dog', () => {
  const round = makeRound('garden', {}, 0, seeded(1))
  expect(round.boards.map((b) => b.words.map((w) => nameOf(w.animal, w.lang)).sort())).toEqual([['いぬ', 'ねこ'], ['cat', 'dog']])
})

it('makes clear boards everywhere, at every stage, of every kind', () => {
  for (const area of AREAS) {
    for (const finds of [{}, all(1)]) {
      for (let rounds = 0; rounds < 14; rounds++) {
        const round = makeRound(area, finds, rounds, seeded(rounds * 7 + 3))
        for (const board of round.boards) {
          expect(isClear(board)).toBe(true)
          expect(board.cells.length).toBeLessThanOrEqual(16)
        }
      }
    }
  }
})

it('never brings more than two strangers at once', () => {
  for (let seed = 0; seed < 20; seed++) {
    const round = makeRound('forest', { bear: { ja: 1, en: 0 } }, 7, seeded(seed))
    expect(round.boards[0].words.filter((w) => w.animal !== 'bear').length).toBeLessThanOrEqual(2)
  }
})

it('has friends visit an area where hardly anybody lives', () => {
  const garden = Object.fromEntries(animalsIn('garden').map((a) => [a, { ja: 1, en: 1 }]))
  const words = makeRound('farm', garden, 3, seeded(2)).boards[0].words.map((w) => w.animal)
  expect(words).toHaveLength(3)
  expect(words.filter((a) => animalsIn('farm').includes(a))).toHaveLength(2)
})

it('goes on having special rounds, both kinds, for good', () => {
  for (let from = 4; from < 60; from += 6) {
    const kinds = Array.from({ length: 6 }, (_, i) => kindAfter(from + i))
    expect(kinds).toContain('secret')
    expect(kinds).toContain('mixed')
  }
  expect(makeRound('farm', {}, 4, seeded(1)).kind).toBe('plain')
  const mixed = makeRound('farm', all(1), 7, seeded(1))
  expect(mixed.kind).toBe('mixed')
  expect(new Set(mixed.boards[0].words.map((w) => w.lang)).size).toBe(2)
})

it('hides the spelling little by little', () => {
  const shown = (found: number) => shownLetters('cat', found).map((s, i) => (s ? 'cat'[i] : '_')).join('')
  expect([0, 1, 2, 3, 9].map(shown)).toEqual(['cat', 'ca_', 'c__', '___', '___'])
})

it('opens an area when three live in the one before', () => {
  const [a, b, c] = animalsIn('garden')
  const home = { ja: 1, en: 0 }
  expect(isOpen({ [a]: home, [b]: home }, 'farm')).toBe(false)
  expect(isOpen({ [a]: home, [b]: home, [c]: home }, 'farm')).toBe(true)
  expect(isOpen({ [a]: home, [b]: home, [c]: home }, 'forest')).toBe(false)
})
