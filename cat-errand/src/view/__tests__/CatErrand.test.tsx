// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { App } from '../../app/App'
import { stubStorage } from '../../lib/__tests__/memoryStorage'
import { seeded } from '../../lib/__tests__/seeded'
import { hintOf, makeRound, rowsOf, runOf, type Round } from '../../rules/round'
import { SAVE_KEY, emptySave, loadSave } from '../../state/save'
import { HINT_AFTER_MS, HINT_AGAIN_MS } from '../useHint'

let storage: Map<string, string>
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] })
  storage = stubStorage()
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.useRealTimers()
})

const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms))
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const now = () => loadSave().round!
const lay = (card: number) => fireEvent.pointerDown(document.querySelector(`[data-card="${card}"]`)!)
const take = (place: number) => fireEvent.pointerDown(document.querySelector(`[data-place="${place}"] button`)!)
const phase = () => document.querySelector('.walker')?.getAttribute('data-phase')
const cat = () => document.querySelector('.cat')!.getAttribute('src')!.match(/cat-(\w+)/)![1]
const store = (rounds: number, round: Round) => storage.set(SAVE_KEY, JSON.stringify({ ...emptySave(), rounds, round, practised: ['jump', 'ring', 'fix'] }))
const open = (rounds: number, round = makeRound(rounds, seeded(rounds + 1))) => {
  store(rounds, round)
  render(<App />)
  press('あそぶ')
}
const solve = () => {
  for (let hint = hintOf(now()); hint; hint = hintOf(now())) {
    if ('slot' in hint) take(hint.slot)
    else lay(hint.card)
  }
}
/** Lays a row that ends in one of these ways. */
const layFor = (...ends: string[]) => {
  const round = now()
  const row = rowsOf(round.hand.length, round.slots.length).find((slots) => ends.includes(runOf({ ...round, slots }).end))
  row?.forEach(lay)
  return row
}

it('goes from the first touch to the town, and on to the next round', () => {
  render(<App />)
  press('あそぶ')
  expect(document.querySelectorAll('.tile')).toHaveLength(9)
  lay(0)
  lay(1)
  press('いくよ')
  // Kept at once, even if the game is closed now.
  expect(loadSave()).toMatchObject({ rounds: 1, round: null })
  wait(15000)
  expect(screen.getByRole('group', { name: 'おはな どおり' })).toBeTruthy()
  // The points first; the street is still dark.
  for (let i = 0; i < 4; i++) wait(800)
  expect(screen.getByLabelText('40てん')).toBeTruthy()
  expect(screen.getByText('しんきろく！')).toBeTruthy()
  expect(document.querySelectorAll('.house.lit')).toHaveLength(0)
  press('まちへ')
  expect(screen.getByText('うさぎが きたよ！')).toBeTruthy()
  expect(screen.getAllByRole('button', { name: 'おともだち' })).toHaveLength(1)
  expect(document.querySelectorAll('.house.lit')).toHaveLength(1)
  expect(document.querySelector('.fireworks')).not.toBeNull()
  press('あそぶ')
  expect(now().hand).toHaveLength(3)
})

it.each([2, 5, 4, 6, 8, 17, 28, 30, 32, 41, 70])('can be finished by tapping alone after %i rounds', (rounds) => {
  open(rounds)
  solve()
  press('いくよ')
  expect(loadSave().rounds).toBe(rounds + 1)
  wait(30000)
  expect(document.querySelector('.town')).not.toBeNull()
})

it('gives no sign that the row is right', () => {
  open(7)
  const looks = () => [document.querySelector('.field')!.outerHTML, document.querySelector('.go')!.outerHTML, document.querySelectorAll('.hint, .mark, .active').length]
  lay(0)
  const before = looks()
  solve()
  expect(looks()).toEqual(before)
  wait(HINT_AFTER_MS + 100)
  expect(looks()).toEqual(before)
})

it.each([['pond', 'wet'], ['rock', 'dizzy'], ['edge', 'wobble'], ['lost', 'wonder'], ['missing', 'wonder'], ['passed', 'wonder']])('shows what happens at the end: %s', (end, pose) => {
  const random = seeded(end.length)
  let round = makeRound(9, random)
  while (!rowsOf(5, 3).some((slots) => runOf({ ...round, slots }).end === end)) round = makeRound(9, random)
  open(9, round)
  const row = layFor(end)!
  press('いくよ')
  expect(phase()).toBe('walk')
  expect(document.querySelectorAll('.active')).toHaveLength(1)
  for (let i = 0; i < 100 && phase() === 'walk'; i++) wait(100)
  expect([phase(), cat()]).toEqual(['stop', pose])
  expect(document.querySelectorAll('.asks')).toHaveLength(['missing', 'passed'].includes(end) ? 1 : 0)
  expect(document.querySelectorAll('.call')).toHaveLength(end === 'passed' ? 1 : 0)
  wait(3000)
  // Back where it began, with the row as it was and a trail to see what went wrong.
  expect([phase(), cat()]).toEqual(['rest', 'stand'])
  expect(now()).toMatchObject({ slots: row, tries: 1 })
  expect(document.querySelectorAll('.mark')).toHaveLength(1)
  const { steps } = runOf(now())
  expect(document.querySelectorAll('.paw')).toHaveLength(new Set(steps.filter((s) => s.fate === 'on').map((s) => s.to)).size)
  take(0)
  expect(document.querySelectorAll('.mark')).toHaveLength(0)
})

it('changes one card in the middle, with one touch out and one in', () => {
  open(7)
  ;[0, 1, 2].forEach(lay)
  lay(3)
  expect(document.querySelector('[data-shake]')).not.toBeNull()
  expect(now().slots).toEqual([0, 1, 2])
  take(1)
  lay(3)
  expect(now().slots).toEqual([0, 3, 2])
})

it('comes straight back when a card is touched on the way, but not once it will arrive', () => {
  open(7)
  layFor('lost', 'edge')
  press('いくよ')
  wait(300)
  take(0)
  expect(phase()).toBe('rest')
  expect(now().slots[0]).toBeNull()
  solve()
  press('いくよ')
  take(0)
  expect(phase()).toBe('walk')
  expect(loadSave().rounds).toBe(8)
})

it('flies around the sky only when the first walk arrives', () => {
  const phases = () => {
    const seen = new Set<string>()
    for (let i = 0; i < 300 && document.querySelector('.walker'); i++) {
      seen.add(phase()!)
      wait(100)
    }
    return [...seen]
  }
  open(7)
  solve()
  press('いくよ')
  expect(phases()).toEqual(['walk', 'give', 'flight'])
  cleanup()
  open(7)
  lay(0)
  press('いくよ')
  expect(phases()).toEqual(['walk', 'stop', 'back', 'rest'])
  solve()
  press('いくよ')
  expect(phases()).toEqual(['walk', 'give'])
})

it('helps after a long quiet, or after two walks, with one card only', () => {
  open(7)
  expect(document.querySelector('.hint')).toBeNull()
  wait(HINT_AFTER_MS + 100)
  expect(document.querySelectorAll('.hint')).toHaveLength(1)
  fireEvent.pointerDown(document.body)
  expect(document.querySelector('.hint')).toBeNull()
  layFor('lost', 'edge')
  for (let i = 0; i < 2; i++) {
    press('いくよ')
    wait(9000)
  }
  wait(600)
  expect(now().tries).toBe(2)
  expect(document.querySelectorAll('.hint')).toHaveLength(1)
})

it('keeps helping after four walks, until the row arrives', () => {
  open(7)
  layFor('lost', 'edge')
  for (let i = 0; i < 4; i++) {
    press('いくよ')
    wait(9000)
  }
  wait(600)
  let touches = 0
  for (; hintOf(now()); touches++) {
    const card = document.querySelector('.hint button')!
    fireEvent.pointerDown(card)
    expect(document.querySelector('.hint')).toBeNull()
    wait(HINT_AGAIN_MS + 100)
  }
  expect(touches).toBeGreaterThan(0)
  press('いくよ')
  expect(loadSave().rounds).toBe(8)
})

it('shows the hand in the first round only, card after card and then the button', () => {
  open(0)
  expect(document.querySelectorAll('.hand .guide-hand')).toHaveLength(1)
  lay(0)
  lay(1)
  expect(document.querySelectorAll('.hand .guide-hand')).toHaveLength(0)
  expect(document.querySelectorAll('.go .guide-hand')).toHaveLength(1)
  cleanup()
  open(1)
  expect(document.querySelector('.guide-hand')).toBeNull()
})

it('shows what the ring will use again, and lights it when its time comes', () => {
  open(6)
  expect(screen.getByRole('group', { name: '2かい' }).textContent).toContain('2かいめ')
  const copies = () => [...document.querySelectorAll('.copy')].map((copy) => copy.querySelector('.card-art')?.outerHTML ?? null)
  const laid = () => [0, 1].map((place) => document.querySelector(`[data-place="${place}"] .card-art`)?.outerHTML ?? null)
  expect(copies()).toEqual([null, null])
  lay(1)
  expect(copies()).toEqual(laid())
  expect(copies()[0]).not.toBeNull()
  take(0)
  expect(copies()).toEqual([null, null])
  solve()
  expect(copies()).toEqual(laid())
  press('いくよ')
  const seen: string[] = []
  for (let i = 0; i < 60 && phase() === 'walk'; i++) {
    expect(document.querySelectorAll('.active')).toHaveLength(1)
    const now = `${document.querySelector('.lap.now b')!.textContent}${document.querySelector('.active')!.classList.contains('copy') ? ' copy' : ''}`
    if (seen[seen.length - 1] !== now) seen.push(now)
    wait(100)
  }
  expect(seen).toEqual(['1', '2 copy'])
})

it('sways the copy too when the walk went wrong the second time round', () => {
  const random = seeded(3)
  const fails = (round: Round) => rowsOf(4, 2).find((slots) => {
    const { end, steps } = runOf({ ...round, slots })
    return end !== 'arrived' && steps[steps.length - 1].lap === 2
  })
  let round = makeRound(12, random)
  while (!fails(round)) round = makeRound(12, random)
  open(12, round)
  fails(round)!.forEach(lay)
  press('いくよ')
  wait(9000)
  expect(document.querySelectorAll('.mark')).toHaveLength(1)
  expect(document.querySelector('.place-for-card.marked .mark')).not.toBeNull()
  expect(document.querySelectorAll('.copy.marked')).toHaveLength(1)
})

it.each([[4, 'jump'], [6, 'ring'], [8, 'fix']])('leads by the hand through the first round of a kind: %i, %s', (rounds, kind) => {
  storage.set(SAVE_KEY, JSON.stringify({ version: 1, rounds, round: makeRound(rounds, seeded(2)) }))
  render(<App />)
  press('あそぶ')
  expect(now()).toMatchObject({ kind, practice: true, cols: 3 })
  const pointed = () => {
    expect(document.querySelectorAll('.guide-hand')).toHaveLength(1)
    return document.querySelector('.guide-hand')!.parentElement!
  }
  const touched: string[] = []
  for (let i = 0; i < 9 && loadSave().rounds === rounds; i++) {
    const place = pointed()
    const button = place.matches('button') ? place : place.querySelector('button')!
    touched.push(button.getAttribute('aria-label') ?? button.textContent!)
    if (place.matches('button')) {
      fireEvent.click(place)
      if (loadSave().rounds === rounds) wait(9000)
    } else fireEvent.pointerDown(button)
  }
  expect(touched).toEqual({
    jump: ['みぎに ジャンプ', 'うえに 1', 'いくよ'],
    ring: ['みぎに 1', 'うえに 1', 'いくよ'],
    fix: ['いくよ', 'まほうの れつ したに 1', 'みぎに 1', 'いくよ'],
  }[kind])
  expect(loadSave()).toMatchObject({ rounds: rounds + 1, practised: [kind] })
})

it('points at the card to take out when another was laid in practice', () => {
  storage.set(SAVE_KEY, JSON.stringify({ version: 1, rounds: 4 }))
  render(<App />)
  press('あそぶ')
  lay(1)
  expect(document.querySelector('[data-place="0"] .guide-hand')).not.toBeNull()
})

it('goes on where it was left, and shows only the streets that are open', () => {
  open(5)
  lay(2)
  const left = now()
  press('おうち')
  press('ひかりの まち')
  expect(screen.getByRole('group', { name: 'いちご どおり' })).toBeTruthy()
  press('まえの とおり')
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
  expect(loadSave()).toMatchObject({ rounds: 0, round: { cols: 3, hand: { length: 2 } } })
})

it('offers a way out when drawing fails', () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  storage.set(SAVE_KEY, JSON.stringify({ ...emptySave(), rounds: 3 }))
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
