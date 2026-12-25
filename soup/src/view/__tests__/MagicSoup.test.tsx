// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { stubStorage } from '../../lib/__tests__/memoryStorage'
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

it('keeps carrying for the first finger when others touch the screen', () => {
  render(<MagicSoup onHome={() => {}} />)
  const item = button('いちご')
  fireEvent.pointerDown(item, { pointerId: 1, clientX: 0, clientY: 0 })
  fireEvent.pointerMove(item, { pointerId: 1, clientX: 60, clientY: 0 })
  tap(button('しずく'), 2)
  fireEvent.pointerUp(item, { pointerId: 2, clientX: 0, clientY: 0 })
  expect(saved().pot).toEqual([])
  // Without layout everything is at 0,0, so any drop lands in the pot.
  fireEvent.pointerUp(item, { pointerId: 1, clientX: 60, clientY: 0 })
  expect(saved().pot).toEqual(['strawberry'])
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
