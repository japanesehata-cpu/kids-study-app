// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest'
import { stubStorage } from '../../lib/__tests__/memoryStorage'
import { seeded } from '../../lib/__tests__/seeded'
import { ANIMAL_OF, FRIENDS_MAX, pick, type Soup } from '../../rules/friends'
import { fits, type Ingredient } from '../../rules/ingredients'
import { isGranted, type Wish } from '../../rules/wish'
import { SAVE_KEY, emptySave, loadSave, writeSave, type Save } from '../save'
import { addIngredient, placeFriend, serve, startSoup } from '../session'

beforeEach(() => void stubStorage())

const cook = (save: Save, soup: Ingredient[]) => serve(soup.reduce(addIngredient, save))!
const WISH: Wish = { wanted: ['carrot'], misses: 0 }

describe('cooking', () => {
  it('needs a treat and two pieces of finery, and takes no fourth', () => {
    expect(addIngredient(emptySave(), 'star').pot).toEqual([])
    const two = (['carrot', 'egg', 'star'] as Ingredient[]).reduce(addIngredient, emptySave())
    expect(two.pot).toEqual(['carrot', 'star'])
    expect(serve(two)).toBeNull()
    const full = addIngredient(two, 'crown')
    expect(addIngredient(full, 'drop')).toBe(full)
  })

  it('keeps the friend and empties the pot', () => {
    const { save, served } = cook(emptySave(), ['egg', 'crown', 'drop'])
    expect(save.pot).toEqual([])
    expect(save.friends).toEqual(served.friends)
    expect(served.friends).toMatchObject([{ species: 'chick', ingredients: ['egg', 'crown', 'drop'] }])
    expect(save.guideDone).toBe(true)
  })

  it('welcomes a special friend together with the animal', () => {
    const { save, served } = cook(emptySave(), ['egg', 'crown', 'crown'])
    expect(served.friends.map((f) => f.species)).toEqual(['chick', 'smallPrincess'])
    expect(save.friends).toEqual(served.friends)
    expect(save.friends[0].x).not.toBe(save.friends[1].x)
    expect(save.totalFriends).toBe(2)
  })

  it('puts new ingredients on the shelf with the soup after the 5th and the 12th friend', () => {
    let save = emptySave()
    const served: number[] = []
    const started: number[] = []
    for (let i = 0; i < 13; i++) {
      save = cook(save, ['egg', 'crown', 'drop']).save
      served.push(save.shelf.length)
      save = startSoup(save, seeded(i))
      started.push(save.shelf.length)
    }
    expect(served).toEqual([12, 12, 12, 12, 12, 18, 18, 18, 18, 18, 18, 18, 24])
    expect(started).toEqual([12, 12, 12, 12, 18, 18, 18, 18, 18, 18, 18, 24, 24])
  })

  it('makes room for a newcomer in a full castle without splitting up the rooms', () => {
    const friend = { species: 'bear' as const, ingredients: ['star', 'star', 'star'] as Ingredient[], y: 0.5 }
    const friends = Array.from({ length: FRIENDS_MAX }, (_, i) => ({ ...friend, x: i / FRIENDS_MAX }))
    const { save } = cook({ ...emptySave(), friends, totalFriends: 900 }, ['ice', 'drop', 'star'])
    expect(save.friends).toHaveLength(FRIENDS_MAX - 4)
    expect(save.friends[0]).toEqual(friends[5])
    expect(save.totalFriends).toBe(901)
  })
})

describe('wishes', () => {
  const met = (ingredients: Soup) => [{ species: ANIMAL_OF[ingredients[0]], ingredients, x: 0.5, y: 0.5 }]

  it('appear only after seven friends and two soups', () => {
    const at = (totalFriends: number, soupsSinceWish: number) =>
      startSoup({ ...emptySave(), friends: met(['egg', 'drop', 'crown']), totalFriends, soupsSinceWish }, seeded(1)).wish
    expect(at(6, 6)).toBeNull()
    expect(at(9, 1)).toBeNull()
    expect(at(7, 7)).not.toBeNull()
  })

  it('ask only for what the child has used before, and for less if that is all there is', () => {
    const save = { ...emptySave(), friends: met(['egg', 'star', 'star']), totalFriends: 9, soupsSinceWish: 9, wishLevel: 3 as const }
    for (let i = 0; i < 50; i++) expect(startSoup(save, seeded(i)).wish!.wanted).toEqual(['egg', 'star'])
  })

  it('wait until a treat has called its animal', () => {
    const before = { species: 'bear' as const, ingredients: ['star', 'drop', 'crown'] as Ingredient[], x: 0.5, y: 0.5 }
    const save = { ...emptySave(), friends: [before], totalFriends: 9, soupsSinceWish: 9 }
    expect(startSoup(save, seeded(1)).wish).toBeNull()
    expect(startSoup({ ...save, friends: [before, ...met(['ice', 'star', 'star'])], totalFriends: 6, shelf: [] }, seeded(1)).wish).toBeNull()
    expect(startSoup({ ...save, friends: [before, ...met(['ice', 'star', 'star'])] }, seeded(1)).wish!.wanted).toEqual(['ice'])
  })

  it('stay, with the friend still welcome, when not granted', () => {
    const { save, served } = cook({ ...emptySave(), totalFriends: 8, wish: WISH }, ['ice', 'star', 'drop'])
    expect(served.granted).toBe(false)
    expect(served.friends).toMatchObject([{ species: 'penguin' }])
    expect(save.friends).toHaveLength(1)
    expect(save.wish).toEqual({ ...WISH, misses: 1 })
  })

  it('ask for more after two are granted, up to three features', () => {
    let save: Save = { ...emptySave(), totalFriends: 8 }
    const levels: number[] = []
    for (let i = 0; i < 6; i++) {
      const result = cook({ ...save, wish: WISH }, ['carrot', 'star', 'star'])
      expect(result.served.granted).toBe(true)
      expect(result.save).toMatchObject({ wish: null, soupsSinceWish: 0 })
      save = result.save
      levels.push(save.wishLevel)
    }
    expect(levels).toEqual([1, 2, 2, 3, 3, 3])
  })
})

it('never gets stuck in 2,000 random soups', () => {
  const random = seeded(7)
  let save = emptySave()
  for (let i = 0; i < 2000; i++) {
    save = startSoup(save, random)
    const { save: next, served } = cook(save, [0, 1, 2].reduce<Ingredient[]>((pot) => [...pot, pick(save.shelf.filter((i) => fits(pot, i)), random)], []))
    if (served.wish) expect(served.granted).toBe(isGranted(served.wish, served.friends[0].ingredients))
    save = next
  }
  expect(save.totalFriends).toBeGreaterThan(2000)
  expect(save.wishLevel).toBe(3)
})

describe('save', () => {
  it('restores the pot, the friends where they were put, and the wish', () => {
    let { save } = cook({ ...emptySave(), totalFriends: 8, wish: WISH }, ['ice', 'star', 'drop'])
    save = startSoup(save, seeded(1))
    save = addIngredient(addIngredient(placeFriend(save, 0, 0.3, 1.4), 'honey'), 'lemon')
    expect(save.friends[0]).toMatchObject({ x: 0.3, y: 1 })
    writeSave(save)
    expect(loadSave()).toEqual(save)
  })

  it('shows everything already met in saves from before there was a shelf', () => {
    const { shelf: _, ...old } = { ...emptySave(), totalFriends: 6, pot: ['ice', 'lemon'] }
    localStorage.setItem(SAVE_KEY, JSON.stringify(old))
    expect(loadSave()).toMatchObject({ pot: ['ice', 'lemon'], shelf: { length: 18 } })
  })

  it('keeps the friends from before there were treats, and has all the treats at once', () => {
    const friend = { species: 'unicorn', ingredients: ['drop', 'drop', 'drop'], x: 0.5, y: 0.5 }
    const shelf = ['strawberry', 'drop', 'lemon', 'star', 'flower', 'bubble', 'crown', 'ribbon', 'wings']
    const old = { ...emptySave(), totalFriends: 8, friends: [friend], shelf, pot: ['star', 'drop'], wish: { wanted: ['strawberry', 'crown'], misses: 1 } }
    localStorage.setItem(SAVE_KEY, JSON.stringify(old))
    expect(loadSave()).toMatchObject({ friends: [friend], totalFriends: 8, shelf: { length: 18 }, pot: [], wish: null })
  })

  it('starts fresh from unreadable data', () => {
    localStorage.setItem(SAVE_KEY, '{oops')
    expect(loadSave()).toEqual(emptySave())
  })

  it('drops only what is damaged', () => {
    const { save } = cook({ ...emptySave(), totalFriends: 2 }, ['egg', 'star', 'drop'])
    const bad = { ...save, pot: ['flame', 'egg', 5, 'star'], wish: { ...WISH, wanted: ['flame'] }, friends: [{ species: 'cow' }, ...save.friends], wishLevel: 9 }
    localStorage.setItem(SAVE_KEY, JSON.stringify(bad))
    expect(loadSave()).toEqual({ ...save, pot: ['egg', 'star'], wish: null, wishLevel: 1 })
  })
})
