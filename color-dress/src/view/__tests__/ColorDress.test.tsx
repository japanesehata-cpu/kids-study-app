// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from '../../app/App'
import { stubStorage } from '../../lib/__tests__/memoryStorage'
import { BOOK, COLORS, type Drop, type Mix } from '../../rules/colors'
import { noDishes, type Part } from '../../rules/orders'
import { SAVE_KEY, emptySave, loadSave, type Dress, type Round, type Save } from '../../state/save'
import { FRIEND_NAMES, PART_NAMES, S, WEARER_NAMES } from '../strings'

let storage: Map<string, string>
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance', 'requestAnimationFrame', 'cancelAnimationFrame'] })
  storage = stubStorage()
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

const button = (name: string | RegExp) => screen.getByRole('button', { name })
const press = (name: string | RegExp) => fireEvent.click(button(name))
/** In small steps: one thing can only follow another after React has drawn in between. */
const wait = (ms: number) => {
  for (let passed = 0; passed < ms; passed += 50) act(() => void vi.advanceTimersByTime(50))
}
const open = (save: Partial<Save> = {}, where = S.play) => {
  storage.set(SAVE_KEY, JSON.stringify({ ...emptySave(), ...save }))
  render(<App />)
  press(where)
}
const BOTTLES: Record<Drop, RegExp> = { red: /^あかの しずく/, blue: /^あおの しずく/, yellow: /^きいろの しずく/, white: /^しろの しずく/ }
const pour = (...drops: Drop[]) => drops.forEach((drop) => press(BOTTLES[drop]))
const choose = (part: Part) => press(PART_NAMES[part])
const left = () => Object.values(BOTTLES).map((name) => screen.queryByRole('button', { name })?.getAttribute('aria-label')?.match(/\d+/)?.[0] ?? null)
const now = () => document.querySelector('.round:not(.gone-by)')!
const shown = (part: Part) => now().querySelector<HTMLElement>(`.person .part.${part}`)!.dataset.color ?? null
const wrong = () => [...now().querySelectorAll('.part.wrong')].map((e) => e.className)
const hinted = () => [...now().querySelectorAll('.hint')].map((e) => e.getAttribute('aria-label'))

const ROUND: Round = { kind: 'order', wearer: 'curls', wish: { ribbon: 'purple', skirt: 'orange' }, shelf: [3, 2, 1, 0], dishes: noDishes(), tries: 0 }
const AT: Partial<Save> = { dressed: 6, level: 2, round: ROUND }

describe('the first dress', () => {
  it('is done with nothing but two touches', () => {
    open()
    // There is no yellow bottle yet, and none of blue is needed.
    expect(left()).toEqual(['1', '0', null, '1'])
    pour('red')
    expect(shown('skirt')).toBe('red')
    expect(document.querySelector('.hearts')).toBeNull()
    pour('white')
    expect(shown('skirt')).toBe('pink')
    expect(document.querySelector('.hearts')).toBeTruthy()
    expect(loadSave()).toMatchObject({ dressed: 1, level: 1, colors: { pink: [1, 0, 0, 1] } })
    expect(document.querySelectorAll('.step.done')).toHaveLength(1)
    wait(2200)
    expect(document.querySelector('.new-color')?.textContent).toBe('ももいろ')
    wait(3600)
    expect(now().querySelectorAll('.part-touch')).toHaveLength(2)
    expect(loadSave().round).toBeTruthy()
  })

  it('is shown by a hand, one bottle after the other', () => {
    open()
    expect(document.querySelector('.guide-hand')).toBeNull()
    wait(3100)
    expect(document.querySelector('.guide-hand')?.closest('button')).toBe(button(BOTTLES.red))
    fireEvent.pointerDown(document.body)
    expect(document.querySelector('.guide-hand')).toBeNull()
    pour('red')
    wait(3100)
    expect(document.querySelector('.guide-hand')?.closest('button')).toBe(button(BOTTLES.white))
  })
})

describe('sharing out', () => {
  it('can be put right after "not yet", without beginning again', () => {
    open(AT)
    pour('red', 'red', 'blue')
    choose('skirt')
    pour('blue', 'yellow')
    expect(wrong()).toEqual([])
    pour('red')
    // Everything is used: now, and not before, both parts sway.
    expect(wrong()).toHaveLength(2)
    expect(document.querySelector('.hearts')).toBeNull()
    expect(loadSave().round?.tries).toBe(1)
    press('あおを もどす')
    expect(wrong()).toEqual([])
    expect(left()).toEqual(['0', '1', '0', '0'])
    expect(shown('skirt')).toBe('orange')
    choose('ribbon')
    pour('blue')
    expect(shown('ribbon')).toBe('purple')
    expect(document.querySelector('.hearts')).toBeTruthy()
    expect(loadSave()).toMatchObject({ dressed: 7, guests: [{ wearer: 'curls', colors: { ribbon: 'purple', skirt: 'orange' } }] })
  })

  it('does not take a fifth drop into one part', () => {
    open({ ...AT, round: { ...ROUND, dishes: { ...noDishes(), ribbon: ['red', 'red', 'blue', 'blue'] }, shelf: [1, 0, 1, 0] } })
    pour('red')
    expect(left()).toEqual(['1', '0', '1', '0'])
    expect(shown('ribbon')).toBe('purple')
  })

  it('takes nothing more once it is done', () => {
    open({ ...AT, round: { ...ROUND, dishes: { ...noDishes(), ribbon: ['red', 'blue'], skirt: ['yellow'] }, shelf: [1, 0, 0, 0] } })
    choose('skirt')
    pour('red')
    const before = storage.get(SAVE_KEY)
    expect(now().querySelectorAll('.part-touch')).toHaveLength(0)
    for (const name of [BOTTLES.red, /もどす/]) for (const each of screen.getAllByRole('button', { name })) fireEvent.click(each)
    expect(storage.get(SAVE_KEY)).toBe(before)
  })

  it('goes on where it was left', () => {
    open({ ...AT, round: { ...ROUND, dishes: { ...noDishes(), ribbon: ['red', 'blue'] }, shelf: [2, 1, 1, 0] } })
    expect(shown('ribbon')).toBe('purple')
    press(S.home)
    press(S.play)
    expect(shown('ribbon')).toBe('purple')
    expect(left()).toEqual(['2', '1', '1', '0'])
  })

  it('shows the color that came out where the card had a question mark', () => {
    open({ ...AT, round: { ...ROUND, kind: 'surprise', wish: { ribbon: 'purple', skirt: '?' }, dishes: { ...noDishes(), ribbon: ['red', 'blue'] }, shelf: [0, 0, 1, 0] } })
    expect(document.querySelectorAll('.wish-card .question').length).toBeGreaterThan(0)
    choose('skirt')
    pour('yellow')
    expect(document.querySelector('.wish-card .question')).toBeNull()
    expect(document.querySelector<HTMLElement>('.wish-card .part.skirt')!.dataset.color).toBe('yellow')
  })
})

describe('help', () => {
  const STUCK: Partial<Save> = { ...AT, round: { ...ROUND, dishes: { ...noDishes(), ribbon: ['red', 'blue', 'blue'], skirt: ['yellow', 'red'] }, shelf: [1, 0, 0, 0] } }

  it('comes after twenty seconds, and points to one thing only', () => {
    open(STUCK)
    wait(19000)
    expect(hinted()).toEqual([])
    wait(1500)
    expect(hinted()).toEqual([button(BOTTLES.red).getAttribute('aria-label')])
    fireEvent.pointerDown(document.body)
    expect(hinted()).toEqual([])
  })

  it('comes at once when it was not right for the third time, until something is touched', () => {
    open({ ...STUCK, round: { ...STUCK.round!, tries: 1 } })
    choose('skirt')
    pour('red')
    expect(hinted()).toEqual([])
    const takeLast = () => fireEvent.click(screen.getAllByRole('button', { name: /もどす/ }).at(-1)!)
    takeLast()
    pour('red')
    expect(hinted()).toHaveLength(1)
    takeLast()
    expect(hinted()).toEqual([])
  })
})

describe('her own dress and the ball', () => {
  const OWN: Round = { kind: 'own', wearer: 'coco', wish: { ribbon: '?', sleeves: '?', skirt: '?' }, shelf: [1, 0, 0, 1], dishes: { ribbon: ['red', 'blue'], sleeves: ['blue'], skirt: [] }, tries: 0 }
  const guests: Dress[] = (['bob', 'braids', 'buns', 'waves', 'curls'] as const).map((wearer, i) => ({ wearer, colors: { skirt: 'pink' }, points: 50 + i * 10 }))

  it('is ready when it is left alone, and everybody dances', () => {
    open({ dressed: 5, level: 1, phase: 'own', round: OWN, guests })
    expect(screen.queryByRole('img', { name: S.wish })).toBeNull()
    choose('skirt')
    pour('red', 'white')
    wait(2500)
    // A touch: perhaps she changes her mind.
    fireEvent.pointerDown(document.body)
    wait(2500)
    expect(loadSave().phase).toBe('own')
    wait(700)
    expect(loadSave()).toMatchObject({ phase: 'ball', round: null, closet: [{ ribbon: 'purple', sleeves: 'blue', skirt: 'pink' }] })
    // First the points are counted, as long as she likes to look at them.
    wait(20000)
    expect(document.querySelector('.score-total')?.getAttribute('aria-label')).toBe('350てん')
    expect(screen.getByText(S.record)).toBeTruthy()
    press(S.dance)
    wait(1000)
    for (const name of [...Object.values(WEARER_NAMES), FRIEND_NAMES.strawberryFairy]) expect(button(name)).toBeTruthy()
    expect(screen.getByText('いちごの ようせいが きたよ！')).toBeTruthy()
    wait(3800)
    expect(document.querySelector('.gift')).toBeTruthy()
    wait(7000)
    // The next five, now with yellow.
    expect(loadSave()).toMatchObject({ phase: 'order', dressed: 5, guests: [] })
    expect(left()[2]).not.toBeNull()
  })

  it('is not ready while a part is bare', () => {
    open({ dressed: 5, phase: 'own', round: OWN, guests })
    pour('red', 'white')
    wait(8000)
    expect(loadSave().phase).toBe('own')
  })

  it('goes on dancing as long as she touches them', () => {
    open({ dressed: 10, phase: 'ball', guests, best: 900, beaten: 900 })
    wait(4000)
    expect(screen.getByText(S.best(900))).toBeTruthy()
    press(S.dance)
    for (let i = 0; i < 4; i++) {
      wait(8000)
      fireEvent.pointerDown(button(WEARER_NAMES.bob))
      press(WEARER_NAMES.bob)
    }
    expect(loadSave().phase).toBe('ball')
    // The yellow bottle is given only once.
    expect(document.querySelector('.gift')).toBeNull()
    wait(10200)
    expect(loadSave().phase).toBe('order')
  })
})

it('shows no words but the names of colors', () => {
  open({ ...AT, round: { ...ROUND, dishes: { ...noDishes(), ribbon: ['red'] }, shelf: [2, 2, 1, 0] } })
  const words = [...document.querySelectorAll('.dressing *')].flatMap((e) => [...e.childNodes]).filter((n) => n.nodeType === Node.TEXT_NODE && /[\p{L}]/u.test(n.textContent ?? '')).map((n) => n.textContent)
  const names = Object.values(COLORS).map(({ name }) => name as string)
  expect(words.sort()).toEqual(['あか', 'むらさき'])
  expect(words.every((word) => names.includes(word!))).toBe(true)
})

describe('the points', () => {
  const ready: Round = { ...ROUND, shelf: [1, 0, 0, 0], dishes: { ribbon: ['red', 'red', 'blue', 'blue'], sleeves: [], skirt: ['yellow'] } }

  it('pop up with the dress and add up on the tag', () => {
    open({ ...AT, round: ready, row: 2, guests: [{ wearer: 'bob', colors: { skirt: 'pink' }, points: 90 }] })
    expect(screen.getByRole('img', { name: '90てん' })).toBeTruthy()
    choose('skirt')
    pour('red')
    expect(document.querySelector('.points')?.textContent).toBe('+120てん3かい れんぞく')
    expect(screen.getByRole('img', { name: '210てん' })).toBeTruthy()
  })

  it('show their record on the start screen, once there is one', () => {
    storage.set(SAVE_KEY, JSON.stringify({ ...emptySave(), best: 540 }))
    render(<App />)
    expect(screen.getByText('いちばん 540てん')).toBeTruthy()
    cleanup()
    storage.clear()
    render(<App />)
    expect(document.querySelector('.start-best')).toBeNull()
  })
})

describe('the book of colors', () => {
  it('has a place for all of them, and tells how one was made', () => {
    open({ colors: { purple: [2, 2, 0, 0], pink: [1, 0, 0, 1] } }, S.book)
    expect(screen.getAllByRole('img', { name: S.unknown })).toHaveLength(28)
    press('むらさき')
    const card = screen.getByRole('dialog', { name: 'むらさき' })
    expect(card.querySelectorAll('.recipe-mix .drop-art')).toHaveLength(4)
    press(S.close)
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(document.querySelector('.petals')).toBeNull()
  })

  it('throws petals when it is full', () => {
    open({ colors: Object.fromEntries(BOOK.map((color) => [color, [1, 0, 0, 0] as Mix])) }, S.book)
    expect(document.querySelector('.petals')).toBeTruthy()
  })
})

it('shows six of her dresses at a time, the newest first', () => {
  const closet = BOOK.slice(0, 8).map((skirt) => ({ skirt }))
  open({ closet }, S.closet)
  const skirts = () => [...document.querySelectorAll<HTMLElement>('.part.skirt')].map((e) => e.dataset.color)
  expect(skirts()).toEqual(BOOK.slice(2, 8).reverse())
  press(S.after)
  expect(skirts()).toEqual(BOOK.slice(0, 2).reverse())
  press(S.before)
  expect(skirts()).toHaveLength(6)
  press(S.home)
  expect(button(S.play)).toBeTruthy()
})
