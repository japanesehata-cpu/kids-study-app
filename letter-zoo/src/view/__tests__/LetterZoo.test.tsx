// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { App } from '../../app/App'
import { stubStorage } from '../../lib/__tests__/memoryStorage'
import { animalsIn } from '../../rules/animals'
import type { Board, Word } from '../../rules/board'
import { SAVE_KEY, emptySave, loadSave } from '../../state/save'
import { HELP_AFTER_MS } from '../useHelp'

let storage: Map<string, string>
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] })
  storage = stubStorage()
  // Every cell is 100 wide and high.
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    const { cols, rows } = now() ?? { cols: 3, rows: 3 }
    return { left: 0, top: 0, width: cols * 100, height: rows * 100, right: cols * 100, bottom: rows * 100, x: 0, y: 0, toJSON: () => null }
  })
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.useRealTimers()
})

const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms))
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const now = (): Board | undefined => {
  const { round } = loadSave()
  return round?.boards[round.at]
}
const cell = (n: number) => document.querySelector<HTMLElement>(`[data-cell="${n}"]`)!
const joined = () => document.querySelectorAll('.letter.joined').length
const tap = (path: number[]) => path.forEach((n) => fireEvent.click(cell(n), { detail: 0 }))
const at = (n: number) => ({ clientX: (n % now()!.cols) * 100 + 50, clientY: Math.floor(n / now()!.cols) * 100 + 50 })
const slide = (path: number[], pointerId = 1) => {
  fireEvent.pointerDown(cell(path[0]), { pointerId, ...at(path[0]) })
  for (const n of path.slice(1)) fireEvent.pointerMove(cell(path[0]), { pointerId, ...at(n) })
}
const lift = (pointerId = 1) => fireEvent.pointerUp(document.querySelector('.board')!, { pointerId })

const RABBIT: Word = { animal: 'rabbit', lang: 'ja', path: [0, 1, 2], found: false }
const CAT: Word = { animal: 'cat', lang: 'ja', path: [3, 4], found: false }
const start = (words = [RABBIT, CAT]) => {
  const cells = Array(9).fill(null)
  for (const w of words) [...{ rabbit: 'うさぎ', cat: 'ねこ' }[w.animal as 'rabbit' | 'cat']].forEach((letter, i) => (cells[w.path[i]] = letter))
  const board = { cols: 3, rows: 3, cells, words }
  storage.set(SAVE_KEY, JSON.stringify({ ...emptySave(), rounds: 2, round: { area: 'garden', kind: 'plain', at: 0, boards: [board] } }))
  render(<App />)
  press('あそぶ')
}

it('goes from the first tap to the zoo by tapping alone, in both languages', () => {
  render(<App />)
  press('あそぶ')
  for (const lang of ['ja', 'en']) {
    for (const { path } of now()!.words) tap(path)
    expect(now()!.words.every((w) => w.found && w.lang === lang)).toBe(true)
    wait(2100)
  }
  expect(screen.getByText('おにわ')).toBeTruthy()
  // Counted up first; only then do the two move in, one after the other.
  for (let i = 0; i < 8; i++) wait(600)
  expect(screen.getByLabelText('140てん')).toBeTruthy()
  expect(screen.getByText('しんきろく！')).toBeTruthy()
  expect(document.querySelectorAll('.resident.hiding')).toHaveLength(animalsIn('garden').length)
  press('どうぶつえんへ')
  wait(700)
  expect(document.querySelectorAll('.resident.hiding')).toHaveLength(animalsIn('garden').length - 1)
  wait(1600)
  expect(screen.getByRole('button', { name: 'ねこ' }).textContent).toBe('ねこcat')
  expect(document.querySelectorAll('.resident.hiding')).toHaveLength(animalsIn('garden').length - 2)
  expect(document.querySelector('.confetti')).not.toBeNull()
  press('あそぶ')
  expect(loadSave()).toMatchObject({ rounds: 1, round: { area: 'garden', at: 0 } })
})

it('finds an animal the moment the finger reaches the last letter', () => {
  start()
  slide([0, 1])
  expect(joined()).toBe(2)
  fireEvent.pointerMove(document.querySelector('.board')!, { pointerId: 1, ...at(2) })
  expect(now()!.words[0].found).toBe(true)
  // The rest of the stroke means nothing.
  fireEvent.pointerMove(document.querySelector('.board')!, { pointerId: 1, ...at(4) })
  expect(joined()).toBe(0)
})

it('keeps the beginning of a name when the finger lifts, and lets go of anything else', () => {
  start()
  slide([0, 1])
  lift()
  expect(joined()).toBe(2)
  slide([2])
  expect(now()!.words[0].found).toBe(true)
  lift()
  slide([4, 3])
  lift()
  expect(joined()).toBe(0)
  expect(document.querySelectorAll('.letter.shake')).toHaveLength(2)
})

it('is not held up by a palm that rests on the screen', () => {
  start()
  fireEvent.pointerDown(document.querySelector('.cards')!, { pointerId: 7, clientX: 0, clientY: 0 })
  fireEvent.pointerDown(cell(0), { pointerId: 9, ...at(0) })
  wait(400)
  slide([3, 4], 8)
  expect(now()!.words[1].found).toBe(true)
})

it('helps after a while: first a fidget, then the hand', () => {
  start()
  expect(document.querySelector('.fidget, .guide-hand')).toBeNull()
  wait(HELP_AFTER_MS + 10)
  expect(document.querySelector('.fidget')!.textContent).toBe('う')
  wait(HELP_AFTER_MS + 10)
  expect(document.querySelector('.guide-hand')).not.toBeNull()
  fireEvent.pointerDown(document.body)
  expect(document.querySelector('.fidget, .guide-hand')).toBeNull()
})

it('helps at once after three wrong ways', () => {
  start()
  for (let i = 0; i < 3; i++) {
    slide([4, 3])
    lift()
  }
  wait(500)
  expect(document.querySelector('.fidget')).not.toBeNull()
})

it('tells the first letter, and nothing more, when a card is touched', () => {
  start()
  const card = document.querySelector<HTMLElement>('.card[data-animal="rabbit"]')!
  expect(card.textContent).toBe('')
  fireEvent.click(card)
  expect(card.textContent).toBe('う')
})

it('gives fewer points once the card has told a letter', () => {
  start()
  fireEvent.click(document.querySelector<HTMLElement>('.card[data-animal="rabbit"]')!)
  tap(RABBIT.path)
  tap(CAT.path)
  expect(now()!.words.map((w) => w.points)).toEqual([10, 20])
})

it('gives fewer points once a letter has fidgeted, and only for that one', () => {
  start()
  wait(HELP_AFTER_MS + 10)
  tap(CAT.path)
  tap(RABBIT.path)
  expect(now()!.words.map((w) => w.points)).toEqual([10, 20])
})

it('carries on when it was closed after the last find', () => {
  start([{ ...RABBIT, found: true }, { ...CAT, found: true }])
  wait(2100)
  expect(document.querySelector('.zoo')).not.toBeNull()
  expect(loadSave().round).toBeNull()
})
