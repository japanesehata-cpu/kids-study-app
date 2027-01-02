// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { App } from '../../app/App'
import { stubStorage } from '../../lib/__tests__/memoryStorage'
import type { Round } from '../../rules/rounds'
import { SAVE_KEY, emptySave, loadSave } from '../../state/save'
import { FRIEND_NAMES } from '../strings'

let storage: Map<string, string>
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] })
  storage = stubStorage()
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

const PLACE = 'かくれている ところ'
const button = (name: string, index = 0) => screen.getAllByRole('button', { name })[index]
const press = (name: string, index = 0) => fireEvent.click(button(name, index))
const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms))
/** Until everybody has hidden, one phase after the other. */
const untilHidden = () => {
  wait(3100)
  wait(5100)
}
const scene = () => document.querySelector<HTMLElement>('.scene')!.dataset
const start = (save: object) => {
  storage.set(SAVE_KEY, JSON.stringify({ ...emptySave(), ...save }))
  render(<App />)
  press('あそぶ')
}
const ROUND: Round = { kind: 'who', target: 'bear', friends: ['lion', 'bear', 'chick'], covers: ['bush'], part: 'top', tint: null, step: 0 }
const WHERE: Round = { ...ROUND, kind: 'where', covers: ['bush', 'stump', 'log'] }

const answer = (round: Round) => {
  if (round.kind === 'where' || round.kind === 'remember') press(PLACE, round.friends.indexOf(round.target))
  else press(FRIEND_NAMES[round.target])
}

it('goes from the first tap through ばあ！ to the plaza by tapping alone', () => {
  render(<App />)
  press('あそぶ')
  for (let i = 0; i < 5; i++) {
    untilHidden()
    answer(loadSave().round!)
    expect(scene().found).toBe('true')
    // Not at once, so that the friend is seen first.
    expect(button('つぎへ').className).toContain('gone')
    wait(1800)
    expect(button('つぎへ').className).not.toContain('gone')
    press('つぎへ')
  }
  const { party } = loadSave()
  expect(new Set(party).size).toBe(5)
  untilHidden()
  for (let i = 0; i < 5; i++) press(PLACE, i)
  expect(scene().out).toBe('5')
  wait(800)
  expect(document.querySelector('.confetti')).not.toBeNull()
  wait(2700)
  press('つぎへ')
  // They all come for the first time, one after the other.
  const strangers = () => screen.getAllByRole('button', { name: 'まだ あっていない こ' }).length
  expect(strangers()).toBe(12)
  for (let i = 1; i <= 5; i++) {
    wait(1500)
    expect(strangers()).toBe(12 - i)
  }
  for (const friend of party) expect(button(FRIEND_NAMES[friend])).toBeTruthy()
  expect(loadSave()).toMatchObject({ games: 1, party: [], met: party })
  press('あそぶ')
  expect(loadSave().round).not.toBeNull()
})

it.each(['who', 'shadow', 'snack'] as const)('shows more after a wrong card, which stays: %s', (kind) => {
  start({ round: { ...ROUND, kind } })
  untilHidden()
  press('ライオン')
  expect(scene()).toMatchObject({ step: '1', found: 'false' })
  press('ライオン')
  expect(scene().step).toBe('2')
  press('くま')
  expect(scene().found).toBe('true')
})

it.each(['where', 'remember'] as const)('lets somebody else look out and shows more: %s', (kind) => {
  start({ round: { ...WHERE, kind } })
  untilHidden()
  press(PLACE, 0)
  expect(scene()).toMatchObject({ step: '1', found: 'false' })
  wait(1200)
  press(PLACE, 1)
  expect(scene().found).toBe('true')
})

it('answers a touch on the only hiding place without a guess', () => {
  start({ round: ROUND })
  untilHidden()
  press(PLACE)
  expect(scene()).toMatchObject({ step: '0', found: 'false' })
})

it('takes no guess before everybody has hidden', () => {
  start({ round: WHERE })
  press(PLACE, 1)
  expect(scene().found).toBe('false')
  expect(screen.queryByRole('button', { name: /さがす/ })).toBeNull()
})

it('does not tell by name who is hiding', () => {
  start({ round: WHERE })
  untilHidden()
  expect(screen.queryByRole('button', { name: 'ライオン' })).toBeNull()
  expect(screen.getByRole('button', { name: 'さがす こ くま' })).toBeTruthy()
})

it('points at the answer in the very first round only', () => {
  start({ round: ROUND })
  untilHidden()
  wait(1900)
  expect(document.querySelector('.guide-hand')).not.toBeNull()
  cleanup()
  start({ round: ROUND, met: ['owl'] })
  untilHidden()
  wait(1900)
  expect(document.querySelector('.guide-hand')).toBeNull()
  wait(6100)
  expect(document.querySelector('.guide-hand')).not.toBeNull()
})

it('shows no writing while playing', () => {
  start({ round: ROUND })
  untilHidden()
  expect(document.body.textContent?.trim()).toBe('')
})

it('goes on with the same round after a visit home', () => {
  start({ round: ROUND })
  untilHidden()
  press('ライオン')
  press('おうち')
  press('あそぶ')
  expect(loadSave().round).toMatchObject({ target: 'bear', step: 1 })
})
