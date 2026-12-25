import { expect, it } from 'vitest'
import { ANIMALS, CALLS, SPECIALS, isSpecial, moveIn, speciesOf } from '../friends'
import { INGREDIENTS, type Ingredient } from '../ingredients'
import { lookOf } from '../look'

const soups: Ingredient[][] = INGREDIENTS.flatMap((a) => INGREDIENTS.flatMap((b) => INGREDIENTS.map((c) => [a, b, c])))

it('lets the first ingredient alone decide on the animal, and three of a kind on a special friend', () => {
  for (const soup of soups) {
    const [a, b, c] = soup
    expect(speciesOf(soup)).toBe(a === b && b === c ? CALLS[a].special : CALLS[a].animal)
  }
  expect(new Set([...ANIMALS, ...SPECIALS]).size).toBe(24)
  expect(isSpecial(speciesOf(['drop', 'drop', 'drop']))).toBe(true)
  expect(isSpecial(speciesOf(['drop', 'drop', 'star']))).toBe(false)
})

it('knows 936 different friends, 12 of them special', () => {
  const friends = soups.map((s) => (isSpecial(speciesOf(s)) ? speciesOf(s) : speciesOf(s) + JSON.stringify(lookOf(s))))
  expect(new Set(friends).size).toBe(936)
})

it('does not care about the order of the second and the third', () => {
  for (const [a, b, c] of soups) {
    expect(speciesOf([a, b, c])).toBe(speciesOf([a, c, b]))
    expect(lookOf([a, b, c])).toEqual(lookOf([a, c, b]))
  }
})

it('leaves friends from before this rule as they are when somebody moves in', () => {
  const old = { species: 'unicorn' as const, ingredients: ['star', 'star', 'star'] as Ingredient[], x: 0.1, y: 0.2 }
  const friends = moveIn([old], ['star', 'star', 'star'])
  expect(friends[0]).toEqual(old)
  expect(friends[1]).toMatchObject({ species: 'starWizard' })
})
