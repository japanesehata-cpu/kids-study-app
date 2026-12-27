// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { App } from '../../app/App'
import { stubStorage } from '../../lib/__tests__/memoryStorage'
import type { Member } from '../../rules/members'
import { answerOf, type Round } from '../../rules/rounds'
import { SAVE_KEY, emptySave, loadSave } from '../../state/save'
import { FRIEND_NAMES, INSTRUMENT_NAMES, S } from '../strings'

let storage: Map<string, string>
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] })
  storage = stubStorage()
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

const button = (name: string) => screen.getByRole('button', { name })
const press = (name: string) => fireEvent.click(button(name))
const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms))
/** Longer than any row takes, also twice over. */
const LONG = 18_000
const inRow = () => document.querySelectorAll('.row .performer').length
const start = (save: object) => {
  storage.set(SAVE_KEY, JSON.stringify({ ...emptySave(), ...save }))
  render(<App />)
  press('あそぶ')
}

const bear: Member = { friend: 'bear', instrument: 'drum' }
const chick: Member = { friend: 'chick', instrument: 'bell' }
const NEXT: Round = { kind: 'next', members: [bear, chick, bear, chick], open: [3], options: [bear, chick], filled: 0, misses: 0, clean: true }
const COPY: Round = { kind: 'copy', members: [bear, chick], open: [0, 1], options: [chick, bear], filled: 0, misses: 0, clean: true }
const HOLD: Round = {
  kind: 'hold', open: [3], filled: 0, misses: 0, clean: true,
  members: [bear, { friend: 'rabbit', instrument: 'bell' }, { friend: 'kitten', instrument: 'drum' }, chick],
  options: [{ friend: 'chick', instrument: 'drum' }, chick],
}

it('goes from the first tap through a whole parade to the next one by tapping alone', () => {
  render(<App />)
  press('あそぶ')
  for (let i = 0; i < 3; i++) {
    wait(LONG)
    const round = loadSave().round!
    press(FRIEND_NAMES[answerOf(round).friend])
    // Not at once, so that everybody is heard first.
    expect(screen.queryByRole('button', { name: S.next })).toBeNull()
    wait(LONG)
    expect(inRow()).toBe(round.members.length)
    press(S.next)
  }
  expect(loadSave().step).toBe(3)
  expect(screen.queryByRole('button', { name: 'もっきん' })).toBeNull()
  for (const name of ['くま', 'ひよこ', 'うさぎ']) press(name)
  expect(inRow()).toBe(3)
  press(S.march)
  // Saved as the march begins, and the newcomer waits for its end.
  expect(loadSave()).toMatchObject({ marched: true, songs: [[{ friend: 'bear' }, { friend: 'chick' }, { friend: 'rabbit' }]] })
  expect(screen.queryByRole('button', { name: 'もっきん' })).toBeNull()
  wait(LONG)
  expect(button('もっきん')).toBeTruthy()
  press(S.next)
  expect(loadSave()).toMatchObject({ parades: 1, step: 0, row: [], marched: false })
  expect(loadSave().round).not.toBeNull()
})

it('plays the row again after a wrong one, which stays', () => {
  start({ round: NEXT })
  wait(LONG)
  press('くま')
  expect(loadSave().round).toMatchObject({ misses: 1 })
  expect(inRow()).toBe(3)
  press('くま')
  wait(LONG)
  // The same one of the pattern makes itself noticed.
  expect(document.querySelectorAll('.waving')).toHaveLength(1)
  press('ひよこ')
  expect(inRow()).toBe(4)
  expect(document.querySelectorAll('.waving')).toHaveLength(0)
})

it('can be answered while the row still plays, except when it is to be copied', () => {
  start({ round: NEXT })
  press('ひよこ')
  expect(loadSave()).toMatchObject({ step: 1, round: null })
  cleanup()
  start({ round: COPY })
  press('くま')
  expect(loadSave().round).toMatchObject({ filled: 0, misses: 0 })
})

it('shows whom to copy, and then lets the child do it', () => {
  start({ round: COPY })
  expect(inRow()).toBe(0)
  wait(700 + 200)
  expect(inRow()).toBe(1)
  wait(1100)
  expect(inRow()).toBe(2)
  wait(LONG)
  expect(inRow()).toBe(0)
  press('くま')
  expect(inRow()).toBe(1)
  expect(button('くま').className).toContain('gone')
  press('ひよこ')
  expect(loadSave()).toMatchObject({ step: 1, streak: 1 })
})

it('puts an instrument into empty hands', () => {
  start({ round: HOLD })
  wait(LONG)
  expect(button(S.waiting('chick'))).toBeTruthy()
  press(INSTRUMENT_NAMES.drum)
  expect(loadSave().round?.misses).toBe(1)
  press(INSTRUMENT_NAMES.bell)
  expect(button(S.inRow(chick))).toBeTruthy()
})

it('changes the instrument, and the friend once the row is full', () => {
  start({ step: 3, row: [bear, chick, bear, bear] })
  press(S.inRow(chick))
  press('たいこ')
  expect(loadSave().row[1]).toEqual({ friend: 'chick', instrument: 'drum' })
  press('うさぎ')
  expect(loadSave().row).toEqual([bear, { friend: 'rabbit', instrument: 'drum' }, bear, bear])
})

it('marches as often as one likes, and nothing changes on the way', () => {
  start({ step: 3, row: [bear, chick] })
  press(S.march)
  press('うさぎ')
  expect(loadSave().row).toHaveLength(2)
  wait(LONG)
  press('うさぎ')
  press(S.march)
  wait(LONG)
  expect(loadSave().songs.map((song) => song.length)).toEqual([3, 2])
})

it('plays the songs on the shelf', () => {
  storage.set(SAVE_KEY, JSON.stringify({ ...emptySave(), songs: [[bear, chick], [chick]] }))
  render(<App />)
  press(S.shelf)
  expect(document.querySelectorAll('.music-box')).toHaveLength(6)
  expect(document.querySelectorAll('.music-box.empty')).toHaveLength(4)
  press(S.song(1))
  wait(500)
  expect(button(S.song(1)).className).toContain('open')
  press(S.song(2))
  wait(500)
  expect(button(S.song(1)).className).not.toContain('open')
  wait(LONG)
  expect(button(S.song(2)).className).not.toContain('open')
})

it('points at the answer in the very first round only, and later at ココ', () => {
  const hand = () => document.querySelector('.guide-hand')
  start({ round: NEXT })
  expect(hand()).toBeNull()
  wait(LONG)
  expect(hand()).not.toBeNull()
  cleanup()
  start({ round: NEXT, parades: 1 })
  wait(700 + 4500)
  expect(hand()).toBeNull()
  wait(LONG)
  expect(hand()).not.toBeNull()
})

it.each([{ round: NEXT }, { round: HOLD }, { step: 3, row: [bear] }])('shows no writing while playing', (save) => {
  start(save)
  wait(LONG)
  expect(document.body.textContent?.trim()).toBe('')
})

it('goes on with the same round after a visit home', () => {
  start({ round: NEXT })
  press('くま')
  press('おうち')
  press('あそぶ')
  expect(loadSave().round).toMatchObject({ members: NEXT.members, misses: 1 })
})
