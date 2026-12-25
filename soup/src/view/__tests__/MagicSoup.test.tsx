// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { stubStorage } from '../../lib/__tests__/memoryStorage'
import type { Ingredient } from '../../rules/ingredients'
import { SAVE_KEY, emptySave, type Save } from '../../state/save'
import { MagicSoup } from '../MagicSoup'

let stored: Map<string, string>
beforeEach(() => {
  stored = stubStorage()
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

const saved = (): Save => JSON.parse(stored.get(SAVE_KEY)!)
const button = (name: string) => screen.getByRole('button', { name })
/** A finger's tap, with the click that browsers send after it. */
function tap(el: HTMLElement, pointerId = 1) {
  const at = { pointerId, clientX: 100, clientY: 100 }
  fireEvent.pointerDown(el, at)
  fireEvent.pointerUp(el, at)
  fireEvent.click(el)
}
const times = (n: number, f: () => void) => Array.from({ length: n }).forEach(f)

it('makes a whole soup with taps alone, each counted once', () => {
  render(<MagicSoup onHome={() => {}} />)
  tap(button('いちご'))
  expect(saved().pot).toEqual(['strawberry'])
  tap(button('ほし'))
  tap(button('かんむり'))
  times(4, () => tap(button('おなべ')))
  expect(saved().friends).toHaveLength(0)
  tap(button('おなべ'))
  expect(saved().friends).toMatchObject([{ ingredients: ['strawberry', 'star', 'crown'] }])
  expect(button('いちご・ほし・かんむり')).toBeTruthy()

  // The way on appears only once the friend has arrived.
  expect(screen.queryByRole('button', { name: 'スープを つくる' })).toBeNull()
  act(() => vi.advanceTimersByTime(1600))
  tap(button('スープを つくる'))
  tap(button('しずく'))
  expect(saved().pot).toEqual(['drop'])
})

it('stirs by drawing on the pot, and keeps what was stirred when the finger lifts', () => {
  stored.set(SAVE_KEY, JSON.stringify({ ...emptySave(), pot: ['star', 'star', 'star'] }))
  render(<MagicSoup onHome={() => {}} />)
  const draw = (distance: number) => {
    const pot = button('おなべ')
    fireEvent.pointerDown(pot, { pointerId: 1, clientX: 0, clientY: 0 })
    fireEvent.pointerMove(pot, { pointerId: 1, clientX: distance, clientY: 0 })
    fireEvent.pointerUp(pot, { pointerId: 1, clientX: distance, clientY: 0 })
  }
  draw(500)
  expect(saved().friends).toHaveLength(0)
  draw(500)
  expect(saved().friends).toHaveLength(1)
})

it('returns an ingredient that is let go away from the pot', () => {
  render(<MagicSoup onHome={() => {}} />)
  const item = button('いちご')
  // jsdom has no layout: put the pot far from the shelf.
  vi.spyOn(button('おなべ'), 'getBoundingClientRect').mockReturnValue(new DOMRect(1000, 1000, 100, 100))
  fireEvent.pointerDown(item, { pointerId: 1, clientX: 0, clientY: 0 })
  fireEvent.pointerMove(item, { pointerId: 1, clientX: 60, clientY: 0 })
  fireEvent.pointerUp(item, { pointerId: 1, clientX: 60, clientY: 0 })
  expect(saved().pot).toEqual([])
})

it('takes taps that slip, for the ingredients, the pot and the buttons', () => {
  render(<MagicSoup onHome={() => {}} />)
  vi.spyOn(button('おなべ'), 'getBoundingClientRect').mockReturnValue(new DOMRect(1000, 1000, 200, 100))
  // Browsers send no click after a finger that moved this far.
  const slip = (el: HTMLElement) => {
    fireEvent.pointerDown(el, { pointerId: 1, clientX: 0, clientY: 0 })
    fireEvent.pointerMove(el, { pointerId: 1, clientX: 30, clientY: 0 })
    fireEvent.pointerUp(el, { pointerId: 1, clientX: 30, clientY: 0 })
  }
  times(3, () => slip(button('ほし')))
  expect(saved().pot).toHaveLength(3)
  times(4, () => slip(button('おなべ')))
  expect(saved().friends).toHaveLength(0)
  slip(button('おなべ'))
  expect(saved().friends).toHaveLength(1)
  act(() => vi.advanceTimersByTime(1600))
  slip(button('スープを つくる'))
  act(() => vi.advanceTimersByTime(100))
  expect(screen.queryByRole('button', { name: 'スープを つくる' })).toBeNull()
})

it('lets one hand play while a finger of the other rests on the screen', () => {
  const clock = vi.spyOn(performance, 'now').mockReturnValue(1000)
  render(<MagicSoup onHome={() => {}} />)
  const at = { pointerId: 9, clientX: 0, clientY: 0 }
  const resting = button('いちご')
  fireEvent.pointerDown(resting, at)
  tap(button('しずく'))
  tap(button('ほし'))
  expect(saved().pot).toEqual(['drop', 'star'])
  // It was holding the phone: lifting it is no tap.
  clock.mockReturnValue(3000)
  fireEvent.pointerUp(resting, at)
  expect(saved().pot).toEqual(['drop', 'star'])
  tap(button('ほし'))

  fireEvent.pointerDown(button('おなべ'), at)
  times(5, () => tap(button('おなべ')))
  expect(saved().friends).toHaveLength(1)
  clock.mockRestore()
})

it('keeps carrying when other fingers touch the screen', () => {
  render(<MagicSoup onHome={() => {}} />)
  const item = button('いちご')
  fireEvent.pointerDown(item, { pointerId: 1, clientX: 0, clientY: 0 })
  fireEvent.pointerMove(item, { pointerId: 1, clientX: 60, clientY: 0 })
  tap(item, 2)
  expect(stored.has(SAVE_KEY) ? saved().pot : []).toEqual([])
  tap(button('しずく'), 2)
  // Without layout everything is at 0,0, so any drop lands in the pot.
  fireEvent.pointerUp(item, { pointerId: 1, clientX: 60, clientY: 0 })
  expect(saved().pot).toEqual(['drop', 'strawberry'])
})

it('shows the hand only when no finger is busy', () => {
  stored.set(SAVE_KEY, JSON.stringify({ ...emptySave(), guideDone: true }))
  const { container } = render(<MagicSoup onHome={() => {}} />)
  const item = button('いちご')
  fireEvent.pointerDown(item, { pointerId: 1, clientX: 0, clientY: 0 })
  for (let i = 1; i <= 10; i++) {
    act(() => vi.advanceTimersByTime(1000))
    fireEvent.pointerMove(item, { pointerId: 1, clientX: i * 5, clientY: 0 })
  }
  expect(container.querySelector('.soup-hand')).toBeNull()
  act(() => vi.advanceTimersByTime(5100))
  expect(container.querySelector('.soup-hand')).not.toBeNull()
})

const resident = { species: 'bear' as const, ingredients: ['star', 'drop', 'crown'] as Ingredient[], x: 0.5, y: 0.5 }

it('brings the new ingredients out with the next soup, also after leaving in between', () => {
  const start = { ...emptySave(), friends: Array(4).fill(resident), totalFriends: 4, pot: ['star', 'star', 'star'] }
  stored.set(SAVE_KEY, JSON.stringify(start))
  const first = render(<MagicSoup onHome={() => {}} />)
  times(5, () => tap(button('おなべ')))
  expect(first.container.querySelectorAll('[data-ingredient]')).toHaveLength(6)
  first.unmount()
  const { container } = render(<MagicSoup onHome={() => {}} />)
  const lemon = container.querySelector<HTMLElement>('[data-ingredient=lemon]')!
  expect(lemon.parentElement!.style.transform).toContain('translateY(-260px)')
  expect(container.querySelector<HTMLElement>('[data-ingredient=star]')!.parentElement!.style.transform).not.toContain('-260px')
})

it('moves friends in the castle, also after changing rooms while holding one', () => {
  stored.set(SAVE_KEY, JSON.stringify({ ...emptySave(), friends: Array(7).fill(resident), totalFriends: 7 }))
  const { container } = render(<MagicSoup start="castle" onHome={() => {}} />)
  const floor = new DOMRect(0, 0, 400, 400)
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(floor)
  const friend = () => container.querySelector<HTMLElement>('.soup-resident')!
  fireEvent.pointerDown(friend(), { pointerId: 1, clientX: 0, clientY: 0 })
  fireEvent.click(container.querySelector('.soup-arrow')!)
  const before = stored.get(SAVE_KEY)
  fireEvent.pointerDown(friend(), { pointerId: 2, clientX: 0, clientY: 0 })
  fireEvent.pointerMove(friend(), { pointerId: 2, clientX: 80, clientY: 60 })
  fireEvent.pointerUp(friend(), { pointerId: 2, clientX: 80, clientY: 60 })
  expect(stored.get(SAVE_KEY)).not.toBe(before)
  expect(saved().friends[0]).not.toMatchObject({ x: 0.5, y: 0.5 })
  vi.restoreAllMocks()
})

it('counts on the fingers of the princess, who cheers when the friend comes', () => {
  const { container } = render(<MagicSoup onHome={() => {}} />)
  const pose = () => [...container.querySelectorAll('.soup-princess image')].filter((i) => i.getAttribute('opacity') === '1').map((i) => i.getAttribute('href')!.split('/').pop())
  expect(pose()).toEqual(['princess.webp'])
  for (const [i, name] of ['いちご', 'ほし', 'かんむり'].entries()) {
    tap(button(name))
    expect(pose()).toEqual([`princess-${i + 1}.webp`])
  }
  times(5, () => tap(button('おなべ')))
  expect(pose()).toEqual(['princess-joy.webp'])
})

it('falls back to the drawings when pictures cannot be loaded', () => {
  const { container } = render(<MagicSoup onHome={() => {}} />)
  const star = () => container.querySelector('[data-ingredient=star]')!
  expect(star().querySelector('svg')).toBeNull()
  fireEvent.error(star().querySelector('img')!)
  expect(star().querySelector('img')).toBeNull()
  expect(star().querySelector('svg')).not.toBeNull()
  fireEvent.error(container.querySelector('.soup-princess image')!)
  expect(container.querySelector('.soup-princess image')).toBeNull()
  expect(container.querySelector('.soup-princess svg')).not.toBeNull()
  fireEvent.error(container.querySelector('.soup-pot image')!)
  expect(container.querySelector('.soup-pot image')).toBeNull()
  expect(container.querySelector('.soup-pot .soup-liquid')).not.toBeNull()
  const home = button('おうち')
  fireEvent.error(home.querySelector('img')!)
  expect(home.textContent).toBe('🏠')
  tap(button('ほし'))
  expect(saved().pot).toEqual(['star'])
})

it('paints the animal of the first ingredient, and shows a special friend for three of a kind', () => {
  const cook = (names: string[]) => {
    names.forEach((name) => tap(button(name)))
    times(5, () => tap(button('おなべ')))
  }
  const { container } = render(<MagicSoup onHome={() => {}} />)
  const shown = () => container.querySelector('.soup-arrival .friend img')!.getAttribute('src')
  cook(['しずく', 'おはな', 'かんむり'])
  expect(shown()).toMatch(/friend-penguin\.webp$/)
  const pieces = [...container.querySelectorAll('.soup-arrival-friend > .soup-friend-art:first-child image')].map((i) => i.getAttribute('href')!.split('/').pop())
  expect(new Set(pieces)).toEqual(new Set(['flower.webp', 'crown.webp']))
  act(() => vi.advanceTimersByTime(1600))
  tap(button('スープを つくる'))
  cook(['ほし', 'ほし', 'ほし'])
  expect(shown()).toMatch(/friend-starWizard\.webp$/)
  // Without its picture, there is still somebody.
  container.querySelectorAll('.soup-arrival .friend img').forEach((img) => fireEvent.error(img))
  expect(container.querySelector('.soup-arrival .friend')).toBeNull()
  expect(container.querySelector('.soup-arrival-friend svg')).not.toBeNull()
})

it('works by clicks without touches, as VoiceOver sends them', () => {
  render(<MagicSoup onHome={() => {}} />)
  times(3, () => fireEvent.click(button('リボン')))
  times(5, () => fireEvent.click(button('おなべ')))
  expect(saved().friends).toHaveLength(1)
})

it('shows no words or digits in the kitchen and the castle', () => {
  const { container } = render(<MagicSoup onHome={() => {}} />)
  const text = /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}\p{Script=Latin}\d]/u
  expect(container.textContent).not.toMatch(text)
  tap(button('おしろ'))
  expect(container.textContent).not.toMatch(text)
})
