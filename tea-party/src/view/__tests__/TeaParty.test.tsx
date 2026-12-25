// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { App } from '../../app/App'
import { stubStorage } from '../../lib/__tests__/memoryStorage'
import { SAVE_KEY, emptySave, loadSave } from '../../state/save'

let storage: Map<string, string>
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] })
  storage = stubStorage()
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

const button = (name: string, index = 0) => screen.getAllByRole('button', { name })[index]
const press = (name: string, index = 0) => fireEvent.click(button(name, index))
const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms))
const onPlates = () => document.querySelectorAll('[data-on]').length
const start = (save: object) => {
  storage.set(SAVE_KEY, JSON.stringify({ ...emptySave(), ...save }))
  render(<App />)
  press('あそぶ')
}
const plain = (count: number) => ({ welcomed: 1, order: { kind: 'plain', guests: ['rabbit'], wants: { strawberry: count }, asked: { strawberry: count } } })

it('goes from the first tap to a finished cake by tapping alone', () => {
  render(<App />)
  press('あそぶ')
  for (let guest = 0; guest < 3; guest++) {
    const { wants } = loadSave().order!
    const names = { strawberry: 'いちご', lemon: 'レモン', cookie: 'クッキー', jelly: 'ゼリー', ice: 'アイス' }
    for (const [treat, count] of Object.entries(wants)) for (let i = 0; i < count; i++) press(names[treat as keyof typeof names])
    press('ベル')
    expect(document.querySelector('[data-served="true"]')).not.toBeNull()
    expect(screen.queryByRole('button', { name: 'つぎへ' })).toBeNull()
    wait(2200)
    press('つぎへ')
  }
  press('いちご')
  press('ハート')
  expect(document.querySelectorAll('.cake .cake-topping')).toHaveLength(2)
  press('ベル')
  expect(loadSave().cakes[0].toppings).toHaveLength(2)
  press('あそぶ')
  expect(loadSave().order).not.toBeNull()
})

it('lets go of a treat on a tap and keeps the plate on the way out and back', () => {
  start(plain(3))
  press('いちご')
  press('いちご')
  press('レモン')
  press('おさらの レモン')
  press('おうち')
  press('あそぶ')
  expect(onPlates()).toBe(2)
  press('ベル')
  expect(loadSave().order!.wants).toEqual({ strawberry: 1 })
  expect(onPlates()).toBe(0)
})

it('gives no sign when the number is right', () => {
  start(plain(2))
  const look = () => document.querySelector('.party')!.outerHTML.replace(/<div class="party-plate-treats">.*?<\/div>/s, '').replace(/style="[^"]*"/g, '')
  press('いちご')
  wait(1000)
  const before = look()
  press('いちご')
  wait(1000)
  expect(look()).toBe(before)
})

it('shares between twins by tapping them', () => {
  start({ welcomed: 19, party: ['rabbit'], order: { kind: 'twins', guests: ['bear', 'bear'], wants: { ice: 4 }, asked: { ice: 4 } }, table: { plates: [[], []], pile: 4, last: 0 } })
  press('くま', 0)
  press('くま', 0)
  press('くま', 1)
  press('おおざらの アイス')
  press('ベル')
  expect(document.querySelector('[data-served="true"]')).not.toBeNull()
})

it('carries on past a finger that only rests on the screen', () => {
  start(plain(2))
  fireEvent.pointerDown(button('レモン'), { pointerId: 1, clientX: 0, clientY: 0 })
  const berry = button('いちご')
  fireEvent.pointerDown(berry, { pointerId: 2, clientX: 0, clientY: 0 })
  fireEvent.pointerUp(berry, { pointerId: 2, clientX: 30, clientY: 0 })
  expect(onPlates()).toBe(1)
})

it.each([
  ['a guest', plain(3)],
  ['the cake', { cake: { guests: ['rabbit', 'bear', 'mermaid'], color: 'pink', toppings: [{ id: 'star', x: 0.5, y: 0.5 }] } }],
])('shows no words and no numbers with %s', (_, save) => {
  start(save)
  expect(document.body.textContent).toBe('')
})
