import { expect, it } from 'vitest'
import { ANIMALS, ANIMAL_OF, ROOMS, SPECIALS, isSpecial, lovedBy, moveIn, roomOf, seatOf, type Friend } from '../friends'
import { FINERY, TREATS, availableIngredients, fits, type Finery, type Ingredient, type Treat } from '../ingredients'
import { lookOf } from '../look'

const soups = TREATS.flatMap((a) => FINERY.flatMap((b) => FINERY.map((c): [Treat, Finery, Finery] => [a, b, c])))

it('has an animal for every treat and a customer for every piece of finery', () => {
  expect(new Set([...ANIMALS, ...SPECIALS]).size).toBe(24)
  expect(ANIMALS.some(isSpecial)).toBe(false)
  expect(new Set([...ANIMALS, ...SPECIALS].map(lovedBy))).toEqual(new Set([...TREATS, ...FINERY]))
})

it('gives everybody one seat, in the order in which they can come', () => {
  expect(ROOMS.flat().toSorted()).toEqual([...ANIMALS, ...SPECIALS].toSorted())
  expect(ROOMS.every((room) => room.length === 4 && new Set(room.map((s) => JSON.stringify(seatOf(s)))).size === 4)).toBe(true)
  const stage = (room: number) => Math.max(...ROOMS[room].map((s) => [0, 5, 12].findIndex((n) => availableIngredients(n).includes(lovedBy(s)))))
  expect(ROOMS.map((_, i) => stage(i))).toEqual([0, 1, 2, 0, 1, 2])
})

it('knows 936 different animals', () => {
  expect(new Set(soups.map((s) => ANIMAL_OF[s[0]] + JSON.stringify(lookOf(s)))).size).toBe(936)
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

it('changes the clothes of an animal that comes again, and leaves it where it was put', () => {
  const at = (species: Friend['species'], ingredients: Ingredient[], x = 0.1): Friend => ({ species, ingredients, x, y: 0.2 })
  const rabbit = at('rabbit', ['carrot', 'star', 'drop'])
  const friends = [rabbit, at('owl', ['star', 'star', 'star'], 0.7)]
  expect(moveIn(friends, 'rabbit', ['carrot', 'crown', 'wings'])).toEqual([friends[1], { ...rabbit, ingredients: ['carrot', 'crown', 'wings'] }])
  expect(moveIn(friends, 'chick', ['egg', 'crown', 'wings'])).toEqual([...friends, { species: 'chick', ingredients: ['egg', 'crown', 'wings'], ...seatOf('chick') }])
  expect(roomOf('rabbit')).toBe(roomOf('chick'))
})
