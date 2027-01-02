// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { App } from '../../app/App'
import { stubStorage } from '../../lib/__tests__/memoryStorage'
import { seeded } from '../../lib/__tests__/seeded'
import { hintOf, makeRound, rightRoads, type StarRound } from '../../rules/round'
import { SAVE_KEY, emptySave, loadSave } from '../../state/save'
import { HINT_AFTER_MS } from '../useHint'

let storage: Map<string, string>
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] })
  storage = stubStorage()
  // Every cell is 100 wide and high.
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(() => {
    const { cols, rows } = loadSave().round ?? { cols: 3, rows: 3 }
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
const now = () => loadSave().round!
const cell = (n: number) => document.querySelector<HTMLElement>(`[data-cell="${n}"]`)!
const touch = (n: number) => fireEvent.pointerDown(cell(n), { pointerId: n + 10 })
const go = () => fireEvent.pointerDown(screen.getAllByRole('button', { name: 'いくよ' })[0])
const phase = () => document.querySelector('.runner')!.className.split(' ')[1]
const open = (rounds: number) => {
  storage.set(SAVE_KEY, JSON.stringify({ ...emptySave(), rounds, round: makeRound(rounds, seeded(rounds + 1)) }))
  render(<App />)
  press('あそぶ')
}
const solve = () => {
  const round = now()
  if (round.kind === 'stars') rightRoads(round)[0].forEach((n) => fireEvent.click(cell(n), { detail: 0 }))
  else for (let n = hintOf(round); n !== null; n = hintOf(now())) touch(n)
}

it('goes from the first touch to the island, and on to the next round', () => {
  render(<App />)
  press('あそぶ')
  expect(document.querySelectorAll('.cell.cloud')).toHaveLength(1)
  solve()
  go()
  // Kept at once, even if the game is closed now.
  expect(loadSave()).toMatchObject({ rounds: 1, round: null })
  wait(15000)
  expect(screen.getByRole('group', { name: 'おはなの しま' })).toBeTruthy()
  // The points first; nobody has come yet.
  for (let i = 0; i < 4; i++) wait(800)
  expect(screen.getByLabelText('50てん')).toBeTruthy()
  expect(screen.getByText('しんきろく！')).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'おともだち' })).toBeNull()
  press('しまへ')
  expect(screen.getByText('うさぎが きたよ！')).toBeTruthy()
  expect(screen.getAllByRole('button', { name: 'おともだち' })).toHaveLength(1)
  expect(document.querySelector('.confetti')).not.toBeNull()
  press('あそぶ')
  expect(now()).toMatchObject({ cols: 3, rows: 2 })
  expect(screen.getByText(/./, { selector: 'p, h1' }).textContent).toBe('1かい れんぞく')
})

it.each([3, 8, 12, 15, 21, 24])('can be finished by tapping alone after %i rounds', (rounds) => {
  open(rounds)
  solve()
  go()
  expect(loadSave().rounds).toBe(rounds + 1)
  wait(20000)
  expect(document.querySelector('.island')).not.toBeNull()
})

it('gives no sign that the road is joined, or the stars are right', () => {
  for (const rounds of [4, 15]) {
    open(rounds)
    const looks = () => [document.querySelector('.runner')!.outerHTML, document.querySelector('.castle')!.outerHTML, document.querySelector('.star-rack')?.outerHTML]
    const before = looks()
    solve()
    expect(looks()).toEqual(before)
    wait(HINT_AFTER_MS + 100)
    expect(looks()).toEqual(before)
    expect(document.querySelector('.hint')).toBeNull()
    cleanup()
  }
})

it('flies around the sky only when the first run arrives', () => {
  const phases = () => {
    const seen = new Set<string>()
    for (let i = 0; i < 200 && document.querySelector('.runner'); i++) {
      seen.add(phase())
      wait(100)
    }
    return [...seen]
  }
  open(4)
  solve()
  go()
  expect(phases()).toEqual(['run', 'flight', 'enter'])
  cleanup()
  open(4)
  go()
  expect(phases()).toEqual(['run', 'peek', 'back', 'rest'])
  expect(now().tries).toBe(1)
  solve()
  go()
  expect(phases()).toEqual(['run', 'enter'])
})

it('comes straight back when a piece is touched on the way, but not once it will arrive', () => {
  open(4)
  go()
  expect(phase()).toBe('run')
  const n = now().kind === 'plain' ? hintOf(now())! : 0
  touch(n)
  expect(phase()).toBe('rest')
  solve()
  go()
  touch(n)
  expect(phase()).toBe('run')
  expect(loadSave().rounds).toBe(5)
})

it('draws with the finger, goes back over the last cell, and lets another finger rest', () => {
  const stars = [0, 4, 0, 1, 0, 0, 0, 3, 0]
  storage.set(SAVE_KEY, JSON.stringify({ ...emptySave(), rounds: 9, round: { kind: 'stars', cols: 3, rows: 3, stars, target: 5, road: [], tries: 0 } }))
  render(<App />)
  press('あそぶ')
  const board = document.querySelector('.board')!
  const at = (n: number) => ({ clientX: (n % 3) * 100 + 50, clientY: Math.floor(n / 3) * 100 + 50 })
  const road = () => (now() as StarRound).road
  fireEvent.pointerDown(cell(0), { pointerId: 1, ...at(0) })
  fireEvent.pointerMove(board, { pointerId: 1, ...at(2) })
  expect(road()).toEqual([0, 1, 2])
  fireEvent.pointerMove(board, { pointerId: 1, ...at(1) })
  fireEvent.pointerDown(cell(8), { pointerId: 2, ...at(8) })
  fireEvent.pointerMove(board, { pointerId: 1, ...at(4) })
  expect(road()).toEqual([0, 1, 4])
  fireEvent.pointerUp(board, { pointerId: 1 })
  fireEvent.pointerDown(cell(5), { pointerId: 3, ...at(5) })
  fireEvent.pointerMove(board, { pointerId: 3, ...at(8) })
  expect(road()).toEqual([0, 1, 4, 5, 8])
  // Four stars are not five: the castle stays shut and the road stays.
  go()
  wait(10 * 190 + 50)
  expect(document.querySelectorAll('.hollow.full')).toHaveLength(4)
  expect(document.querySelector('.star-rack.short')).not.toBeNull()
  wait(3000)
  expect(document.querySelectorAll('.hollow.full')).toHaveLength(0)
  expect(road()).toEqual([0, 1, 4, 5, 8])
  fireEvent.pointerDown(cell(1), { pointerId: 4, ...at(1) })
  expect(road()).toEqual([0, 1])
})

it('helps after a long quiet, or after two runs, with one place only', () => {
  open(4)
  expect(document.querySelector('.hint')).toBeNull()
  wait(HINT_AFTER_MS + 100)
  expect(document.querySelectorAll('.hint')).toHaveLength(1)
  expect(cell(hintOf(now())!).className).toContain('hint')
  fireEvent.pointerDown(document.body)
  expect(document.querySelector('.hint')).toBeNull()
  for (let i = 0; i < 2; i++) {
    go()
    wait(6000)
  }
  wait(600)
  expect(document.querySelectorAll('.hint')).toHaveLength(1)
})

it('shows the hand in the first round and with the first stars', () => {
  open(0)
  expect(document.querySelector('.guide-hand')).not.toBeNull()
  cleanup()
  open(3)
  expect(document.querySelector('.guide-hand')).not.toBeNull()
  touch(0)
  expect(document.querySelector('.guide-hand')).toBeNull()
  cleanup()
  open(4)
  expect(document.querySelector('.guide-hand')).toBeNull()
})

it('goes on where it was left, and shows only the islands that are open', () => {
  open(5)
  const n = hintOf(now())!
  touch(n)
  const left = now()
  press('おうち')
  press('くもの しま')
  expect(screen.getByRole('group', { name: 'いずみの しま' })).toBeTruthy()
  press('まえの しま')
  expect(screen.getAllByRole('button', { name: 'おともだち' })).toHaveLength(4)
  press('あそぶ')
  expect(now()).toEqual(left)
})

it('erases the record only after asking', () => {
  open(7)
  press('おうち')
  press('はじめから')
  press('はじめから')
  expect(loadSave().rounds).toBe(7)
  press('やめる')
  expect(loadSave().rounds).toBe(7)
  press('はじめから')
  press('けして はじめる')
  expect(loadSave()).toMatchObject({ rounds: 0, round: { cols: 2, rows: 2 } })
})

it('offers a way out when drawing fails', () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  const real = Math.random
  render(<App />)
  vi.spyOn(Math, 'random').mockImplementation(() => {
    throw new Error('broken')
  })
  press('あそぶ')
  expect(document.querySelector('.error')).not.toBeNull()
  vi.spyOn(Math, 'random').mockImplementation(real)
  press('おうち')
  expect(screen.getByRole('button', { name: 'あそぶ' })).toBeTruthy()
})
