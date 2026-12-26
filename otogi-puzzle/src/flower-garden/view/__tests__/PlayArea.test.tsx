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

function storeStuckBoard(seenGuides = ['basic', 'butterfly']) {
  stored.set(
    SAVE_KEY,
    JSON.stringify({
      version: 1,
      lastField: 'ten',
      seenGuides,
      boards: { ten: { target: 10, bloomed: 3, cells: Array(16).fill({ kind: 'fairy', value: 6 }), next: { kind: 'fairy', value: 2 } } },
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
  expect(saved.boards.ten.bloomed).toBe(3)
})

it('introduces the butterflies once, the first time they come', () => {
  storeStuckBoard(['basic'])
  render(<FlowerGarden onHome={() => {}} />)
  fireEvent.click(screen.getByRole('button', { name: S.ok }))
  expect(screen.queryByText(S.butterflyGuide)).toBeNull()
  expect(JSON.parse(stored.get(SAVE_KEY)!).seenGuides).toContain('butterfly')
})

it('keeps the finished screen out of reach until it can be seen', () => {
  const cells = [4, 6, ...Array(14).fill(0)].map((value) => (value ? { kind: 'fairy', value } : null))
  const board = { target: 10, bloomed: 9, cells, next: { kind: 'fairy', value: 2 } }
  stored.set(SAVE_KEY, JSON.stringify({ version: 1, lastField: 'ten', seenGuides: ['basic', 'coco'], boards: { ten: board } }))
  render(<FlowerGarden onHome={() => {}} />)
  finger([200, 200], [150, 200], [110, 200])
  expect(screen.getByText(S.complete).closest<HTMLElement>('.overlay')!.style.pointerEvents).toBe('none')
})

it('introduces each twist once, and leaves sleeping buds out of the butterflies’ walk', () => {
  const cells = Array(16).fill({ kind: 'fairy', value: 7 })
  cells[2] = { kind: 'rainbow', value: 2 }
  cells[9] = { kind: 'sleeper', value: 1 }
  const board = { target: 12, twists: ['rainbow', 'sleeper'], bloomed: 0, cells, next: { kind: 'fairy', value: 2 } }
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
function storeTen(values: number[], over: object = {}, seenGuides = ['basic', 'coco']) {
  const cells = [...values, ...Array(16 - values.length).fill(0)].map((value) => (value ? { kind: 'fairy', value } : null))
  const board = { target: 10, bloomed: 0, cells, next: { kind: 'fairy', value: 1 }, ...over }
  stored.set(SAVE_KEY, JSON.stringify({ version: 1, lastField: 'ten', seenGuides, boards: { ten: board } }))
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
  storeTen([3, 7], { bloomed: 9, golden: [...Array(7).fill(true), false, false] })
  finger(...LEFT)
  const [guest] = JSON.parse(stored.get(SAVE_KEY)!).metGuests as (keyof typeof S.guests)[]
  expect(screen.getByText(S.danceWith(S.guests[guest]))).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: S.seeGarden }))
  expect(screen.getByRole('button', { name: S.guests[guest] })).toBeTruthy()
  cleanup()
  storeTen([3, 7], { bloomed: 9, golden: [...Array(6).fill(true), false, false, false] })
  finger(...LEFT)
  expect(screen.getByText(S.complete)).toBeTruthy()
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
