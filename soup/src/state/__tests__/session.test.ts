// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest'
import { stubStorage } from '../../lib/__tests__/memoryStorage'
import { seeded } from '../../lib/__tests__/seeded'
import { FRIENDS_MAX, pick, speciesOf } from '../../rules/friends'
import { type Ingredient } from '../../rules/ingredients'
import { isGranted } from '../../rules/wish'
import { SAVE_KEY, emptySave, loadSave, writeSave, type Save } from '../save'
import { addIngredient, placeFriend, serve, startSoup } from '../session'

beforeEach(() => void stubStorage())

const cook = (save: Save, soup: Ingredient[]) => serve(soup.reduce(addIngredient, save))!
const WISH = { wanted: ['strawberry' as const], misses: 0 }

describe('cooking', () => {
  it('needs three ingredients and takes no fourth', () => {
    const two = (['star', 'star'] as Ingredient[]).reduce(addIngredient, emptySave())
    expect(serve(two)).toBeNull()
    const full = addIngredient(two, 'crown')
    expect(addIngredient(full, 'drop')).toBe(full)
  })

  it('keeps the friend and empties the pot', () => {
    const { save, served } = cook(emptySave(), ['star', 'crown', 'drop'])
    expect(save.pot).toEqual([])
    expect(save.friends).toEqual([served.friend])
    expect(served.friend).toMatchObject({ species: 'owl', ingredients: ['star', 'crown', 'drop'] })
    expect(save.guideDone).toBe(true)
  })

  it('puts new ingredients on the shelf with the soup after the 5th and the 12th friend', () => {
    let save = emptySave()
    const served: number[] = []
    const started: number[] = []
    for (let i = 0; i < 13; i++) {
      save = cook(save, ['star', 'crown', 'drop']).save
      served.push(save.shelf.length)
      save = startSoup(save, seeded(i))
      started.push(save.shelf.length)
    }
    expect(served).toEqual([6, 6, 6, 6, 6, 9, 9, 9, 9, 9, 9, 9, 12])
    expect(started).toEqual([6, 6, 6, 6, 9, 9, 9, 9, 9, 9, 9, 12, 12])
  })

  it('makes room for a newcomer in a full castle without splitting up the rooms', () => {
    const friend = { species: 'bear' as const, ingredients: ['star', 'star', 'star'] as Ingredient[], y: 0.5 }
    const friends = Array.from({ length: FRIENDS_MAX }, (_, i) => ({ ...friend, x: i / FRIENDS_MAX }))
    const { save } = cook({ ...emptySave(), friends, totalFriends: 900 }, ['drop', 'drop', 'drop'])
    expect(save.friends).toHaveLength(FRIENDS_MAX - 4)
    expect(save.friends[0]).toEqual(friends[5])
    expect(save.totalFriends).toBe(901)
  })
})

describe('wishes', () => {
  const met = (ingredients: Ingredient[]) => [{ species: speciesOf(ingredients), ingredients, x: 0.5, y: 0.5 }]

  it('appear only after seven friends and two soups', () => {
    const at = (totalFriends: number, soupsSinceWish: number) =>
      startSoup({ ...emptySave(), friends: met(['star', 'drop', 'crown']), totalFriends, soupsSinceWish }, seeded(1)).wish
    expect(at(6, 6)).toBeNull()
    expect(at(9, 1)).toBeNull()
    expect(at(7, 7)).not.toBeNull()
  })

  it('ask only for what the child has used before, and for less if that is all there is', () => {
    const save = { ...emptySave(), friends: met(['star', 'star', 'lemon']), totalFriends: 9, soupsSinceWish: 9, wishLevel: 3 as const }
    for (let i = 0; i < 50; i++) expect(startSoup(save, seeded(i)).wish!.wanted).toEqual(['star', 'lemon'])
  })

  it('wait until an ingredient has called its animal', () => {
    const before = { species: 'bear' as const, ingredients: ['star', 'drop', 'crown'] as Ingredient[], x: 0.5, y: 0.5 }
    const save = { ...emptySave(), friends: [before], totalFriends: 9, soupsSinceWish: 9 }
    expect(startSoup(save, seeded(1)).wish).toBeNull()
    expect(startSoup({ ...save, friends: [before, ...met(['drop', 'star', 'star'])] }, seeded(1)).wish!.wanted).toEqual(['drop'])
  })

  it('stay, with the friend still welcome, when not granted', () => {
    const { save, served } = cook({ ...emptySave(), totalFriends: 8, wish: WISH }, ['drop', 'star', 'star'])
    expect(served.granted).toBe(false)
    expect(served.friend.species).toBe('penguin')
    expect(save.friends).toHaveLength(1)
    expect(save.wish).toEqual({ ...WISH, misses: 1 })
  })

  it('ask for more after two are granted, up to three features', () => {
    let save: Save = { ...emptySave(), totalFriends: 8 }
    const levels: number[] = []
    for (let i = 0; i < 6; i++) {
      const result = cook({ ...save, wish: WISH }, ['strawberry', 'star', 'star'])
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
    const { save: next, served } = cook(save, [0, 1, 2].map(() => pick(save.shelf, random)))
    if (served.wish) expect(served.granted).toBe(isGranted(served.wish, served.friend.ingredients))
    save = next
  }
  expect(save.totalFriends).toBe(2000)
  expect(save.wishLevel).toBe(3)
})

describe('save', () => {
  it('restores the pot, the friends where they were put, and the wish', () => {
    let { save } = cook({ ...emptySave(), totalFriends: 8, wish: WISH }, ['drop', 'star', 'star'])
    save = startSoup(save, seeded(1))
    save = addIngredient(placeFriend(save, 0, 0.3, 1.4), 'lemon')
    expect(save.friends[0]).toMatchObject({ x: 0.3, y: 1 })
    writeSave(save)
    expect(loadSave()).toEqual(save)
  })

  it('shows everything already met in saves from before there was a shelf', () => {
    const { shelf: _, ...old } = { ...emptySave(), totalFriends: 6, pot: ['lemon'] }
    localStorage.setItem(SAVE_KEY, JSON.stringify(old))
    expect(loadSave()).toMatchObject({ pot: ['lemon'], shelf: { length: 9 } })
  })

  it('reads friends and wishes from before the first ingredient decided on the animal', () => {
    const friend = { species: 'unicorn', ingredients: ['drop', 'drop', 'drop'], x: 0.5, y: 0.5 }
    const old = { ...emptySave(), totalFriends: 8, friends: [friend], wish: { species: 'bear', wanted: ['strawberry', 'crown'], misses: 1 } }
    localStorage.setItem(SAVE_KEY, JSON.stringify(old))
    expect(loadSave()).toMatchObject({ friends: [friend], wish: { wanted: ['strawberry', 'crown'], misses: 1 } })
  })

  it('starts fresh from unreadable data', () => {
    localStorage.setItem(SAVE_KEY, '{oops')
    expect(loadSave()).toEqual(emptySave())
  })

  it('drops only what is damaged', () => {
    const { save } = cook({ ...emptySave(), totalFriends: 2 }, ['drop', 'star', 'star'])
    const bad = { ...save, pot: ['shoes', 'star', 5], wish: { ...WISH, wanted: ['shoes'] }, friends: [{ species: 'cow' }, ...save.friends], wishLevel: 9 }
    localStorage.setItem(SAVE_KEY, JSON.stringify(bad))
    expect(loadSave()).toEqual({ ...save, pot: ['star'], wish: null, wishLevel: 1 })
  })
})
