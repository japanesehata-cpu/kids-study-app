// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest'
import { stubStorage } from '../../lib/__tests__/memoryStorage'
import { seeded } from '../../lib/__tests__/seeded'
import { ANIMAL_OF, SPECIALS, pick, seatOf, type Friend } from '../../rules/friends'
import { fits, type Finery, type Ingredient, type Treat } from '../../rules/ingredients'
import { cluesFor, isGranted, type Wish } from '../../rules/wish'
import { SAVE_KEY, emptySave, loadSave, writeSave, type Save } from '../save'
import { addIngredient, placeFriend, serve, startSoup } from '../session'

beforeEach(() => void stubStorage())

const cook = (save: Save, soup: Ingredient[]) => serve(soup.reduce(addIngredient, save))!
const WISH: Wish = { wanted: ['carrot', 'crown', 'crown'], misses: 0 }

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
    expect(save.friends).toEqual([served.friend])
    expect(served.friend).toMatchObject({ species: 'chick', ingredients: ['egg', 'crown', 'drop'] })
    expect(save.guideDone).toBe(true)
  })

  it('only dresses an animal anew when it comes again, but counts the visit', () => {
    const first = cook(emptySave(), ['egg', 'crown', 'crown']).save
    const { save } = cook(first, ['egg', 'star', 'drop'])
    expect(save.friends).toMatchObject([{ species: 'chick', ingredients: ['egg', 'star', 'drop'] }])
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
})

describe('wishes', () => {
  const met = (ingredients: [Treat, Finery, Finery]): Friend[] => [{ species: ANIMAL_OF[ingredients[0]], ingredients, x: 0.5, y: 0.5 }]

  it('begin after three friends, and leave a soup in between', () => {
    const at = (totalFriends: number, soupsSinceWish: number) => startSoup({ ...emptySave(), friends: met(['egg', 'drop', 'crown']), totalFriends, soupsSinceWish }, seeded(1)).wish
    expect(at(2, 2)).toBeNull()
    expect(at(4, 0)).toBeNull()
    expect(at(3, 3)).not.toBeNull()
  })

  it('do not begin together with new ingredients', () => {
    const save = { ...emptySave(), friends: met(['egg', 'drop', 'crown']), totalFriends: 5, soupsSinceWish: 5 }
    const stocked = startSoup(save, seeded(1))
    expect(stocked).toMatchObject({ wish: null, shelf: { length: 18 } })
    expect(startSoup(stocked, seeded(1)).wish).not.toBeNull()
  })

  it('stay, with the friend still welcome, when not granted', () => {
    const { save, served } = cook({ ...emptySave(), totalFriends: 8, wish: WISH }, ['ice', 'star', 'drop'])
    expect(served.granted).toBe(false)
    expect(served.friend.species).toBe('penguin')
    expect(save.friends).toHaveLength(1)
    expect(save.wish).toEqual({ ...WISH, misses: 1 })
  })

  it('bring the customer into the castle when granted', () => {
    const { save, served } = cook({ ...emptySave(), totalFriends: 8, wish: WISH }, ['carrot', 'crown', 'crown'])
    expect(served).toMatchObject({ granted: true, friend: { species: 'rabbit' } })
    expect(save).toMatchObject({ wish: null, soupsSinceWish: 0, totalFriends: 9 })
    expect(save.friends.map((f) => f.species)).toEqual(['rabbit', 'smallPrincess'])
  })
})

it('never gets stuck in 2,000 random soups', () => {
  const random = seeded(7)
  let save = emptySave()
  for (let i = 0; i < 2000; i++) {
    save = startSoup(save, random)
    const { save: next, served } = cook(save, [0, 1, 2].reduce<Ingredient[]>((pot) => [...pot, pick(save.shelf.filter((i) => fits(pot, i)), random)], []))
    if (served.wish) expect(served.granted).toBe(isGranted(served.wish, served.friend.ingredients))
    save = next
    expect(new Set(save.friends.map((f) => f.species)).size).toBe(save.friends.length)
  }
  expect(save.totalFriends).toBe(2000)
})

it('brings everybody into the castle when the child follows what sways on the shelf', () => {
  const random = seeded(7)
  let save = emptySave()
  let longest = 0
  for (let i = 0; i < 400; i++) {
    save = startSoup(save, random)
    while (save.pot.length < 3) {
      const fitting = save.shelf.filter((i) => fits(save.pot, i))
      save = addIngredient(save, cluesFor(save.wish, save.pot)[0] ?? pick(fitting, random))
    }
    save = serve(save)!.save
    longest = Math.max(longest, save.wish?.misses ?? 0)
  }
  // Two soups without the whole clue, and the third one grants it.
  expect(longest).toBe(2)
  expect(save.friends).toHaveLength(24)
  expect(SPECIALS.every((s) => save.friends.some((f) => f.species === s))).toBe(true)
})

describe('save', () => {
  it('restores the pot, the friends where they were put, and the wish', () => {
    let { save } = cook({ ...emptySave(), totalFriends: 8, wish: WISH }, ['ice', 'star', 'drop'])
    save = startSoup(save, seeded(1))
    save = addIngredient(addIngredient(placeFriend(save, 'penguin', 0.3, 1.4), 'honey'), 'lemon')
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
    const old = { ...emptySave(), version: 1, totalFriends: 8, friends: [friend], shelf, pot: ['star', 'drop'], wish: { wanted: ['strawberry', 'crown'], misses: 1 } }
    localStorage.setItem(SAVE_KEY, JSON.stringify(old))
    expect(loadSave()).toMatchObject({ friends: [{ ...friend, ...seatOf('unicorn') }], totalFriends: 8, shelf: { length: 18 }, pot: [], wish: null })
  })

  it('keeps the newest of each species from before there were seats, and forgets nobody else', () => {
    const friend = (species: string, last: string) => ({ species, ingredients: ['egg', 'drop', last], x: 0.5, y: 0.5 })
    const friends = [friend('chick', 'star'), friend('angel', 'star'), friend('chick', 'crown'), friend('owl', 'star'), friend('chick', 'wings')]
    localStorage.setItem(SAVE_KEY, JSON.stringify({ ...emptySave(), version: 1, friends, totalFriends: 5, wishLevel: 2, granted: 1, wish: { wanted: ['egg'], misses: 0 } }))
    const save = loadSave()
    expect(save.friends).toEqual([friends[1], friends[3], friends[4]].map((f) => ({ ...f, ...seatOf(f.species as Friend['species']) })))
    expect(save).toMatchObject({ version: 2, totalFriends: 5, wish: null })
    expect(save).not.toHaveProperty('wishLevel')
  })

  it('starts fresh from unreadable data', () => {
    localStorage.setItem(SAVE_KEY, '{oops')
    expect(loadSave()).toEqual(emptySave())
  })

  it('completes a wish from when one piece of finery was enough', () => {
    const save = { ...emptySave(), totalFriends: 4 }
    localStorage.setItem(SAVE_KEY, JSON.stringify({ ...save, wish: { wanted: ['carrot', 'drop'], misses: 2 } }))
    expect(loadSave().wish).toEqual({ wanted: ['carrot', 'drop', 'drop'], misses: 2 })
  })

  it('drops only what is damaged', () => {
    const { save } = cook({ ...emptySave(), totalFriends: 2 }, ['egg', 'star', 'drop'])
    const bad = { ...save, pot: ['flame', 'egg', 5, 'star'], wish: { ...WISH, wanted: ['flame', 'crown'] }, friends: [{ species: 'cow' }, ...save.friends] }
    localStorage.setItem(SAVE_KEY, JSON.stringify(bad))
    expect(loadSave()).toEqual({ ...save, pot: ['egg', 'star'], wish: null })
  })
})
