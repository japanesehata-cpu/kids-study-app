// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { stubStorage } from '../../../shared/__tests__/memoryStorage'
import { cellsOf } from '../../rules/__tests__/helpers'
import { SAVE_KEY } from '../../state/save'
import FlowerGarden from '../FlowerGarden'
import { PlayArea } from '../PlayArea'
import { S } from '../strings'

let stored: Map<string, string>
beforeEach(() => {
  stored = stubStorage()
})
afterEach(cleanup)

/** Moves one finger through the given points; the last one is where it lets go. */
function finger(...points: [number, number][]) {
  const area = screen.getByTestId('play')
  const at = ([clientX, clientY]: [number, number]) => ({ pointerId: 1, clientX, clientY })
  fireEvent.pointerDown(area, at(points[0]))
  for (const p of points.slice(1)) fireEvent.pointerMove(area, at(p))
  fireEvent.pointerUp(area, at(points.at(-1)!))
}

function renderArea() {
  const onSwipe = vi.fn(() => true)
  const cells = cellsOf(0, 5, ...Array(14).fill(0))
  render(<PlayArea cells={cells} target={10} turn={null} swipeEnabled onSwipe={onSwipe} above={null} below={null} />)
  return onSwipe
}

it('takes the larger axis of a slanted swipe', () => {
  const onSwipe = renderArea()
  finger([200, 200], [150, 180], [110, 170])
  expect(onSwipe.mock.calls).toEqual([['left']])
})

it('does nothing when the finger comes back before letting go', () => {
  const onSwipe = renderArea()
  finger([200, 200], [120, 200], [198, 201])
  expect(onSwipe).not.toHaveBeenCalled()
})

it('ignores a second finger', () => {
  const onSwipe = renderArea()
  const area = screen.getByTestId('play')
  fireEvent.pointerDown(area, { pointerId: 1, clientX: 200, clientY: 200 })
  fireEvent.pointerDown(area, { pointerId: 2, clientX: 50, clientY: 50 })
  fireEvent.pointerUp(area, { pointerId: 2, clientX: 250, clientY: 50 })
  expect(onSwipe).not.toHaveBeenCalled()
})

function storeStuckBoard(seenGuides = ['basic', 'butterfly'], helper = true) {
  stored.set(
    SAVE_KEY,
    JSON.stringify({
      version: 1,
      lastField: 'ten',
      seenGuides,
      boards: { ten: { target: 10, bloomed: 3, helper, cells: Array(16).fill({ kind: 'fairy', value: 6 }), next: { kind: 'fairy', value: 2 } } },
    }),
  )
}

it('frees a stuck board once two pieces are chosen, and a choice can be taken back', () => {
  storeStuckBoard()
  render(<FlowerGarden onHome={() => {}} />)
  const pickers = () => screen.queryAllByRole('button', { name: '6' })
  expect(pickers()).toHaveLength(16)
  fireEvent.click(pickers()[0])
  fireEvent.click(pickers()[0])
  fireEvent.click(pickers()[5])
  expect(pickers()).toHaveLength(16)
  fireEvent.click(pickers()[6])
  expect(pickers()).toHaveLength(0)
  expect(document.querySelectorAll('.effects .carrier')).toHaveLength(2)
  const saved = JSON.parse(stored.get(SAVE_KEY)!)
  expect(saved.boards.ten.cells.filter(Boolean)).toHaveLength(14)
  expect(saved.boards.ten).toMatchObject({ bloomed: 3, helper: false })
})

it('introduces the butterfly’s help once, the first time it is needed', () => {
  storeStuckBoard(['basic'])
  render(<FlowerGarden onHome={() => {}} />)
  fireEvent.click(screen.getByRole('button', { name: S.ok }))
  expect(screen.queryByText(S.butterflyGuide)).toBeNull()
  expect(JSON.parse(stored.get(SAVE_KEY)!).seenGuides).toContain('butterfly')
})

/** Lets the points be counted to the end: each step sets the timer of the next. */
function countUp() {
  for (let i = 0; i < 40; i++) act(() => void vi.advanceTimersByTime(300))
}
const button = (name: string) => screen.queryByRole<HTMLButtonElement>('button', { name })

it('keeps the end out of reach until it can be seen, and its buttons until the points are counted', () => {
  vi.useFakeTimers()
  try {
    // Just short of the first resident.
    storeTen([4, 6], { bloomed: 9 }, ['basic', 'coco'], { points: 90 })
    finger([200, 200], [150, 200], [110, 200])
    expect(screen.getByText(S.complete).closest<HTMLElement>('.overlay')!.style.pointerEvents).toBe('none')
    expect(button(S.goOn)).toBeNull()
    expect(document.querySelector('.total-number')!.textContent).toBe('0')
    countUp()
    expect(document.querySelector('.total-number')!.textContent).toBe('260')
    expect(screen.getByText(S.record)).toBeTruthy()

    // 90 + 260 points bring two, who are welcomed one after the other.
    for (const name of ['rabbit', 'bird'] as const) {
      expect(screen.getByText(`${S.residents[name]}が`)).toBeTruthy()
      fireEvent.click(button(S.welcome)!)
      countUp()
    }
    expect(button(S.welcome)).toBeNull()
    fireEvent.click(button(S.goOn)!)
    expect(JSON.parse(stored.get(SAVE_KEY)!)).toMatchObject({ points: 350, best: { ten: 260 }, lastField: 'caterpillar' })
  } finally {
    vi.useRealTimers()
  }
})

it('ends a stuck board without a butterfly, and begins the same field again', () => {
  vi.useFakeTimers()
  try {
    storeStuckBoard(['basic'], false)
    render(<FlowerGarden onHome={() => {}} />)
    expect(screen.queryByText(S.butterflyGuide)).toBeNull()
    countUp()
    expect(screen.getByText(S.left(7))).toBeTruthy()
    expect(document.querySelector('.total-number')!.textContent).toBe('30')
    expect(screen.getByText(S.nextComes(70))).toBeTruthy()
    fireEvent.click(button(S.again)!)
    expect(JSON.parse(stored.get(SAVE_KEY)!)).toMatchObject({ lastField: 'ten', points: 30, boards: { ten: { bloomed: 0 } } })
  } finally {
    vi.useRealTimers()
  }
})

it('introduces each twist once, and leaves sleeping buds out of the butterflies’ walk', () => {
  const cells = Array(16).fill({ kind: 'fairy', value: 7 })
  cells[2] = { kind: 'rainbow', value: 2 }
  cells[9] = { kind: 'sleeper', value: 1 }
  const board = { target: 12, twists: ['rainbow', 'sleeper'], bloomed: 0, helper: true, cells, next: { kind: 'fairy', value: 2 } }
  const save = { version: 1, lastField: 'various', seenGuides: ['basic', 'butterfly'], boards: { various: board } }
  stored.set(SAVE_KEY, JSON.stringify(save))
  render(<FlowerGarden onHome={() => {}} />)
  expect(document.querySelectorAll('.picker')).toHaveLength(15)
  cleanup()

  stored.set(SAVE_KEY, JSON.stringify({ ...save, boards: { various: { ...board, cells: [null, ...cells.slice(1)] } } }))
  render(<FlowerGarden onHome={() => {}} />)
  for (const text of [S.twistGuides.rainbow, S.twistGuides.sleeper]) {
    expect(screen.getByText(text)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: S.ok }))
  }
  expect(screen.queryByRole('button', { name: S.ok })).toBeNull()
  expect(JSON.parse(stored.get(SAVE_KEY)!).seenGuides).toEqual(['basic', 'butterfly', 'rainbow', 'sleeper'])
})

/** A `ten` board with these fairies, everything about ココ already seen unless told otherwise. */
function storeTen(values: number[], over: object = {}, seenGuides = ['basic', 'coco'], saved: object = {}) {
  const cells = [...values, ...Array(16 - values.length).fill(0)].map((value) => (value ? { kind: 'fairy', value } : null))
  const board = { target: 10, bloomed: 0, cells, next: { kind: 'fairy', value: 1 }, ...over }
  stored.set(SAVE_KEY, JSON.stringify({ version: 1, lastField: 'ten', seenGuides, boards: { ten: board }, ...saved }))
  render(<FlowerGarden onHome={() => {}} />)
}
const savedTen = () => JSON.parse(stored.get(SAVE_KEY)!).boards.ten
const LEFT: [number, number][] = [[200, 200], [150, 200], [110, 200]]
const coco = () => document.querySelector('.coco')!

it('raises ココ’s finger only while a flower can open', () => {
  storeTen([3, 7])
  expect(coco().classList).toContain('cue')
  cleanup()
  storeTen([3, 6])
  expect(coco().classList).not.toContain('cue')
})

it('lets a flower open before the next swipe counts', () => {
  vi.useFakeTimers()
  try {
    storeTen([0, 3, 7])
    finger(...LEFT)
    expect(savedTen().bloomed).toBe(0)
    finger(...LEFT)
    expect(savedTen()).toMatchObject({ bloomed: 1, golden: [true] })
    expect(screen.getByText(S.goldenPraise)).toBeTruthy()
    expect(coco().classList).toContain('joy')
    const after = JSON.stringify(savedTen())
    finger([200, 200], [200, 150], [200, 110])
    finger([200, 200], [250, 200], [290, 200])
    expect(JSON.stringify(savedTen())).toBe(after)
    act(() => void vi.advanceTimersByTime(900))
    finger([200, 200], [250, 200], [290, 200])
    finger([200, 200], [200, 250], [200, 290])
    expect(JSON.stringify(savedTen())).not.toBe(after)
  } finally {
    vi.useRealTimers()
  }
})

it('introduces ココ’s sign once, the first time she makes it', () => {
  storeTen([3, 7], {}, ['basic'])
  fireEvent.click(screen.getByRole('button', { name: S.ok }))
  expect(screen.queryByText(S.cocoGuide)).toBeNull()
  expect(JSON.parse(stored.get(SAVE_KEY)!).seenGuides).toContain('coco')
})

it('finishes with the golden dance when nearly every flower is golden', () => {
  vi.useFakeTimers()
  try {
    // Nobody new comes in between.
    const everybody = { points: 99999 }
    storeTen([3, 7], { bloomed: 9, golden: [...Array(7).fill(true), false, false] }, ['basic', 'coco'], everybody)
    finger(...LEFT)
    countUp()
    const [guest] = JSON.parse(stored.get(SAVE_KEY)!).metGuests as (keyof typeof S.guests)[]
    expect(screen.getByText(S.danceWith(S.guests[guest]))).toBeTruthy()
    fireEvent.click(button(S.seeGarden)!)
    for (let i = 0; i < 4; i++) fireEvent.click(button(S.before)!)
    expect(button(S.guests[guest])).toBeTruthy()
    cleanup()
    storeTen([3, 7], { bloomed: 9, golden: [...Array(6).fill(true), false, false, false] }, ['basic', 'coco'], everybody)
    finger(...LEFT)
    countUp()
    expect(screen.getByText(S.complete)).toBeTruthy()
  } finally {
    vi.useRealTimers()
  }
})

it('shows the points of each flower, and the butterfly that the third golden one brings', () => {
  storeTen([3, 7], { bloomed: 2, golden: [true, true] })
  expect(document.querySelector('.score')!.textContent).toBe('50てん')
  expect(document.querySelector('.seat')!.classList).not.toContain('taken')
  finger(...LEFT)
  expect(screen.getByText('+40')).toBeTruthy()
  expect(screen.getByText(S.helperCame)).toBeTruthy()
  expect(document.querySelector('.score')!.textContent).toBe('90てん')
  expect(document.querySelector('.seat')!.classList).toContain('taken')
  expect(savedTen().helper).toBe(true)
})

it('opens the garden where the newest resident lives, and no further', () => {
  // The seventh: the first one of the second place.
  stored.set(SAVE_KEY, JSON.stringify({ version: 1, points: 1450, garden: { total: 2, recent: [7, 10] } }))
  render(<FlowerGarden start="garden" onHome={() => {}} />)
  expect(screen.getByText(S.places.arch)).toBeTruthy()
  expect(button(S.residents.strawberryFairy)).toBeTruthy()
  expect(button(S.residents.puppy)).toBeNull()
  expect(document.querySelector<HTMLElement>('.arrow:not(.back)')!.classList).toContain('gone')
  fireEvent.click(button(S.before)!)
  expect(screen.getByText(S.places.garden)).toBeTruthy()
  expect(button(S.residents.unicorn)).toBeTruthy()
})

it('smiles when tapped, and lets a swipe start on her', () => {
  storeTen([0, 4])
  fireEvent.pointerDown(coco(), { pointerId: 1, clientX: 40, clientY: 500 })
  fireEvent.pointerUp(screen.getByTestId('play'), { pointerId: 1, clientX: 41, clientY: 500 })
  expect(coco().classList).toContain('joy')
  const before = JSON.stringify(savedTen())
  fireEvent.pointerDown(coco(), { pointerId: 1, clientX: 140, clientY: 500 })
  fireEvent.pointerMove(screen.getByTestId('play'), { pointerId: 1, clientX: 40, clientY: 500 })
  fireEvent.pointerUp(screen.getByTestId('play'), { pointerId: 1, clientX: 40, clientY: 500 })
  expect(JSON.stringify(savedTen())).not.toBe(before)
})
