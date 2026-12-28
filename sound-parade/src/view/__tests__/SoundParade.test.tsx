// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from '../../app/App'
import { stubStorage } from '../../lib/__tests__/memoryStorage'
import type { Member } from '../../rules/members'
import { answerOf, type Round } from '../../rules/rounds'
import { SAVE_KEY, emptySave, loadSave } from '../../state/save'
import { INSTRUMENT_NAMES, S } from '../strings'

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
const start = (save: object) => {
  storage.set(SAVE_KEY, JSON.stringify({ ...emptySave(), ...save }))
  render(<App />)
  press('あそぶ')
}

const bear: Member = { friend: 'bear', instrument: 'drum', count: 1 }
const rabbit: Member = { friend: 'rabbit', instrument: 'drum', count: 3 }
const ROUND: Round = { members: [bear, rabbit, bear, rabbit], unit: 2, open: 3, misses: 0 }
const DRUM = INSTRUMENT_NAMES.drum
const marks = () => [...document.querySelectorAll('.row .performer')].map((p) => p.querySelectorAll('.mark').length)
const lit = () => document.querySelectorAll('.mark.lit').length
const hit = (times: number, name = DRUM) => {
  for (let i = 0; i < times; i++) press(name)
}
/** In a parade of one's own the instrument is whichever comes up. */
const big = () => fireEvent.click(document.querySelector('.big-instrument')!)
const make = (times: number) => {
  for (let i = 0; i < times; i++) big()
  press(S.answer)
}
const canHit = () => !(button(DRUM) as HTMLButtonElement).disabled

it('goes from the first tap through a whole parade to the next one by tapping alone', () => {
  render(<App />)
  press('あそぶ')
  for (let i = 0; i < 3; i++) {
    wait(LONG)
    const { instrument, count } = answerOf(loadSave().round!)
    hit(count, INSTRUMENT_NAMES[instrument])
    press(S.answer)
    // Not at once, so that everybody is heard first.
    expect(screen.queryByRole('button', { name: S.next })).toBeNull()
    wait(LONG)
    press(S.next)
  }
  expect(loadSave().step).toBe(3)
  make(1)
  expect(marks()).toEqual([1, 0, 0, 0, 0, 0])
  expect(loadSave().marched).toBe(false)
  make(3)
  // Saved as the march begins, and the newcomer waits for its end.
  expect(loadSave()).toMatchObject({ marched: true })
  expect(loadSave().songs[0].map((m) => m.count)).toEqual([1, 3, 1, 3, 1, 3])
  expect(screen.queryByRole('button', { name: 'もっきん' })).toBeNull()
  wait(LONG)
  expect(button('もっきん')).toBeTruthy()
  expect(marks()).toEqual([1, 3, 1, 3, 1, 3])
  press(S.next)
  expect(loadSave()).toMatchObject({ parades: 1, step: 0, marched: false })
  expect(loadSave().round).not.toBeNull()
})

it.each([1, 2, 4, 5, 6, 9])('does not take %i hits for three', (times) => {
  start({ round: ROUND })
  wait(LONG)
  hit(times)
  expect(marks()).toEqual([1, 3, 1, Math.min(6, times)])
  press(S.answer)
  expect(loadSave()).toMatchObject({ step: 0, round: { misses: 1 } })
  wait(LONG)
  // Wiped away, for another try.
  expect(marks()).toEqual([1, 3, 1, 0])
  hit(3)
  press(S.answer)
  expect(loadSave()).toMatchObject({ step: 1, round: null })
})

it('takes the hits for the answer once the hand has rested, without any button', () => {
  start({ round: ROUND })
  wait(LONG)
  hit(3)
  expect(document.querySelectorAll('.coco-play')).toHaveLength(0)
  wait(2900)
  expect(loadSave().step).toBe(0)
  wait(200)
  expect(loadSave()).toMatchObject({ step: 1, round: null })
})

it('waits for ever for the first hit, and for a slow child between two', () => {
  start({ round: ROUND })
  wait(LONG)
  wait(LONG)
  expect(loadSave().round).toMatchObject({ misses: 0 })
  for (let i = 1; i <= 3; i++) {
    press(DRUM)
    wait(2800)
    expect(marks()[3]).toBe(i)
    // Nothing tells whether it is right.
    expect(loadSave()).toMatchObject({ step: 0, round: { misses: 0 } })
    expect(document.querySelectorAll('.filling')).toHaveLength(1)
    expect(document.querySelectorAll('.unit, .petals, .lit')).toHaveLength(0)
  }
  // Hearing somebody again is no rest.
  fireEvent.pointerDown(document.querySelectorAll('.performer')[1])
  wait(2800)
  expect(loadSave().step).toBe(0)
  wait(300)
  expect(loadSave().step).toBe(1)
})

it('does not take the hits for the answer while the phone is put away', () => {
  start({ round: ROUND })
  wait(LONG)
  hit(2)
  const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true)
  act(() => void document.dispatchEvent(new Event('visibilitychange')))
  wait(LONG)
  expect(loadSave().round).toMatchObject({ misses: 0 })
  hidden.mockRestore()
  act(() => void document.dispatchEvent(new Event('visibilitychange')))
  hit(1)
  wait(3100)
  expect(loadSave().step).toBe(1)
})

it('lets the child hit only when they have played, and hear them again', () => {
  start({ round: ROUND })
  expect(canHit()).toBe(false)
  expect(marks()).toEqual([0, 0, 0, 0])
  wait(700 + 200)
  expect(marks()).toEqual([1, 0, 0, 0])
  wait(LONG)
  expect(canHit()).toBe(true)
  expect(marks()).toEqual([1, 3, 1, 0])
  press(S.listen)
  expect(canHit()).toBe(false)
  expect(marks()).toEqual([0, 0, 0, 0])
  wait(LONG)
  expect(canHit()).toBe(true)
  expect(loadSave().round).toMatchObject({ misses: 0 })
})

it('lets the model show how it goes after a wrong try, and count along after the second', () => {
  start({ round: ROUND })
  wait(LONG)
  hit(1)
  press(S.answer)
  // Rabbit, bear, the child's own, and the rabbit again.
  wait(120 + 3 * 1072 + 100)
  expect(marks()).toEqual([1, 3, 1, 0])
  expect(lit()).toBe(3)
  wait(LONG)
  hit(1)
  expect(lit()).toBe(0)
  press(S.answer)
  wait(LONG)
  expect(lit()).toBe(0)
  hit(2)
  expect(lit()).toBe(2)
  hit(3)
  expect(lit()).toBe(3)
})

it('shows the repeats in two colors once it is right', () => {
  start({ round: ROUND })
  wait(LONG)
  hit(3)
  expect(document.querySelectorAll('.unit')).toHaveLength(0)
  press(S.answer)
  expect([...document.querySelectorAll('.performer')].map((p) => p.className.match(/unit-\d/)?.[0])).toEqual(['unit-0', 'unit-0', 'unit-1', 'unit-1'])
})

it('counts a palm once, and fast fingers every time', () => {
  start({ round: ROUND })
  wait(LONG)
  const touch = (after: number) => {
    act(() => void vi.advanceTimersByTime(after))
    fireEvent.pointerDown(button(DRUM))
  }
  touch(200)
  touch(5)
  touch(10)
  expect(marks()[3]).toBe(1)
  for (let i = 0; i < 3; i++) fireEvent.pointerUp(button(DRUM))
  fireEvent.click(button(DRUM))
  expect(marks()[3]).toBe(1)
  // Two hands in turn, faster than anybody is.
  for (let i = 0; i < 3; i++) {
    touch(30)
    fireEvent.pointerUp(button(DRUM))
  }
  expect(marks()[3]).toBe(4)
})

describe("one's own parade", () => {
  it('has nothing but what the rounds have: one instrument, ココ and the row', () => {
    start({ step: 3, parades: 11 })
    expect(document.querySelectorAll('.tray button')).toHaveLength(1)
    expect(document.querySelectorAll('.stage button')).toHaveLength(1 + 6)
    expect(document.querySelectorAll('.performer.turn')).toHaveLength(1)
    expect(document.querySelectorAll('.slot.later')).toHaveLength(5)
  })

  it('goes on to the next friend when the hand has rested, and not without a hit', () => {
    start({ step: 3 })
    press(S.answer)
    wait(LONG)
    big()
    big()
    wait(2900)
    expect(document.querySelectorAll('.performer.turn')).toHaveLength(1)
    expect(marks()).toEqual([2, 0, 0, 0, 0, 0])
    wait(200)
    // A tap on ココ is no answer for the second friend.
    press(S.answer)
    wait(LONG)
    expect(loadSave().marched).toBe(false)
    expect([...document.querySelectorAll('.performer')].map((p) => p.className.includes('turn'))).toEqual([false, true, false, false, false, false])
  })

  it('shows one after the other how the rule repeats, in two colors, and then marches', () => {
    start({ step: 3 })
    make(2)
    make(4)
    const units = () => [...document.querySelectorAll('.performer')].map((p) => p.className.match(/unit-\d/)?.[0])
    expect(marks()).toEqual([2, 4, 0, 0, 0, 0])
    wait(120 + 2 * 1072 + 200)
    expect(marks()).toEqual([2, 4, 2, 0, 0, 0])
    wait(3 * 1072)
    expect(marks()).toEqual([2, 4, 2, 4, 2, 4])
    expect(units()).toEqual(['unit-0', 'unit-0', 'unit-1', 'unit-1', 'unit-0', 'unit-0'])
    // Nothing changes on the way.
    big()
    press(S.answer)
    expect(marks()).toEqual([2, 4, 2, 4, 2, 4])
  })

  it('can be made anew as often as one likes, with one newcomer', () => {
    start({ step: 3 })
    make(9)
    make(6)
    wait(LONG)
    expect(loadSave().songs[0].map((m) => m.count)).toEqual([6, 6, 6, 6, 6, 6])
    expect(document.querySelectorAll('.guest')).toHaveLength(1)
    make(1)
    expect(marks()).toEqual([1, 0, 0, 0, 0, 0])
    expect(document.querySelectorAll('.guest')).toHaveLength(0)
    make(2)
    wait(LONG)
    expect(document.querySelectorAll('.guest')).toHaveLength(0)
    expect(loadSave().songs.map((song) => song.length)).toEqual([6, 6])
    press(S.next)
    expect(loadSave()).toMatchObject({ parades: 1, step: 0 })
  })

  it('can be left after a march, also after a visit home', () => {
    start({ step: 3, marched: true })
    press(S.next)
    expect(loadSave()).toMatchObject({ parades: 1, step: 0, marched: false })
  })

  it('shows the very first time at once what to do, and points at the arrow in the end', () => {
    start({ step: 3 })
    wait(700)
    expect(document.querySelector('.guide-hand')).not.toBeNull()
    big()
    expect(document.querySelector('.guide-hand')).toBeNull()
    wait(2900)
    expect(document.querySelector('.guide-hand')).toBeNull()
    press(S.answer)
    make(1)
    wait(1072 * 11)
    expect(document.querySelector('.guide-hand')).toBeNull()
    wait(5000)
    wait(7100)
    expect(document.querySelector('.guide-hand')).not.toBeNull()
  })
})

it('plays the songs on the shelf', () => {
  storage.set(SAVE_KEY, JSON.stringify({ ...emptySave(), songs: [[bear, rabbit], [rabbit]] }))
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

it('shows how to answer in the very first round, and later only after a while', () => {
  const hand = () => document.querySelector('.guide-hand')
  start({ round: ROUND })
  expect(hand()).toBeNull()
  wait(700 + 4500)
  wait(700)
  expect(hand()).not.toBeNull()
  press(DRUM)
  expect(hand()).toBeNull()
  wait(2900)
  expect(hand()).toBeNull()
  cleanup()
  start({ round: ROUND, parades: 1 })
  wait(700 + 4500)
  wait(700)
  expect(hand()).toBeNull()
  wait(7000)
  expect(hand()).not.toBeNull()
})

it.each([{ round: ROUND }, { step: 3 }, { step: 3, marched: true }])('shows no writing while playing', (save) => {
  start(save)
  wait(LONG)
  expect(document.body.textContent?.trim()).toBe('')
})

it('goes on with the same round after a visit home', () => {
  start({ round: ROUND })
  wait(LONG)
  hit(2)
  press(S.answer)
  press('おうち')
  press('あそぶ')
  expect(loadSave().round).toMatchObject({ members: ROUND.members, misses: 1 })
})
