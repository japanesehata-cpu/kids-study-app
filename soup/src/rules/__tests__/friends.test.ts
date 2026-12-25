import { expect, it } from 'vitest'
import { ANIMALS, ANIMAL_OF, SPECIALS, SPECIAL_OF, guestsOf, isSpecial, moveIn, type Soup } from '../friends'
import { FINERY, TREATS, fits, type Ingredient } from '../ingredients'
import { lookOf } from '../look'

const soups: Soup[] = TREATS.flatMap((a) => FINERY.flatMap((b) => FINERY.map((c): Soup => [a, b, c])))

it('lets the treat alone decide on the animal, and brings a special friend along for two of a kind', () => {
  for (const soup of soups) {
    const [treat, one, other] = soup
    expect(guestsOf(soup)).toEqual(one === other ? [ANIMAL_OF[treat], SPECIAL_OF[one]] : [ANIMAL_OF[treat]])
  }
  expect(new Set([...ANIMALS, ...SPECIALS]).size).toBe(24)
  expect(ANIMALS.some(isSpecial)).toBe(false)
})

it('knows 936 different animals', () => {
  expect(new Set(soups.map((s) => guestsOf(s)[0] + JSON.stringify(lookOf(s)))).size).toBe(936)
})

it('does not care about the order of the finery, and dresses every animal alike', () => {
  for (const [treat, one, other] of soups) {
    expect(lookOf([treat, one, other])).toEqual(lookOf([treat, other, one]))
    expect(lookOf([treat, one, other])).toEqual(lookOf(['carrot', one, other]))
  }
})

it('takes one treat first, and then two pieces of finery', () => {
  expect(fits([], 'carrot')).toBe(true)
  expect(fits([], 'star')).toBe(false)
  expect(fits(['carrot'], 'egg')).toBe(false)
  expect(fits(['carrot', 'star'], 'star')).toBe(true)
  expect(fits(['carrot', 'star', 'star'], 'star')).toBe(false)
})

it('leaves friends from before these rules as they are when somebody moves in', () => {
  const old = { species: 'unicorn' as const, ingredients: ['star', 'star', 'star'] as Ingredient[], x: 0.1, y: 0.2 }
  const friends = moveIn([old], 'owl', ['moon', 'star', 'drop'])
  expect(friends[0]).toEqual(old)
  expect(friends[1]).toMatchObject({ species: 'owl' })
  expect(lookOf(old.ingredients).sparkle).toBe(true)
})
