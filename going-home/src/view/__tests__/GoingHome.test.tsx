// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from '../../app/App'
import { stubStorage } from '../../lib/__tests__/memoryStorage'
import { goodChoices, type Round } from '../../rules/rounds'
import { WAYS, type Tool } from '../../rules/tools'
import { SAVE_KEY, emptySave, loadSave } from '../../state/save'
import { S, TOOL_NAMES, wayName } from '../strings'

let storage: Map<string, string>
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance', 'requestAnimationFrame', 'cancelAnimationFrame'] })
  storage = stubStorage()
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

const button = (name: string) => screen.getByRole('button', { name })
const press = (name: string) => fireEvent.click(button(name))
/** In small steps: one move can only follow another after React has drawn in between. */
const wait = (ms: number) => {
  for (let passed = 0; passed < ms; passed += 50) act(() => void vi.advanceTimersByTime(50))
}
const start = (save: object = {}) => {
  storage.set(SAVE_KEY, JSON.stringify({ ...emptySave(), ...save }))
  render(<App />)
  press(S.play)
  wait(1200)
}
/** Longer than any move takes. */
const ACT = 4400
const tools = () => [...document.querySelectorAll('.shelf .slot')].map((slot) => slot.querySelector('button')?.getAttribute('aria-label') ?? null)
const use = (tool: Tool) => press(TOOL_NAMES[tool])
const isBusy = () => document.querySelector('.shelf.busy') !== null
const catX = () => Number(/--u\) \* (-?[\d.]+)/.exec(document.querySelector<HTMLElement>('.round:not(.gone-by) .mover.cat')!.style.transform)![1])

const ROUND: Round = { places: ['river', 'rain'], shelf: ['stairs', 'umbrella', 'boat'], used: [], slips: 0, here: 0, returns: 0 }
const PAIR = { trips: 6, level: 3, step: 1, round: ROUND, album: ['river:boat'] }

describe('the first trip', () => {
  it('goes all the way home with nothing but touches', () => {
    start()
    for (const tool of ['boat', 'stairs', 'umbrella'] as const) {
      use(tool)
      // Across, out of the picture, and into the next one.
      wait(ACT + 2500)
    }
    expect(document.querySelector('.at-home')).toBeTruthy()
    expect(loadSave()).toMatchObject({ trips: 0, step: 3, album: ['river:boat', 'cliff:stairs', 'rain:umbrella'] })
    wait(2500)
    expect(document.querySelector('.together')).toBeTruthy()
    expect(document.querySelector('.gift')).toBeTruthy()
    wait(7000)
    expect(loadSave()).toMatchObject({ trips: 1, step: 0 })
    expect(tools()).toContain(TOOL_NAMES.slide)
  })

  it('waits at home while the screen is being touched', () => {
    start({ step: 2, round: { ...ROUND, places: ['rain'], shelf: ['stairs', 'umbrella'] } })
    use('umbrella')
    wait(ACT + 2500 + 1500)
    for (let i = 0; i < 4; i++) {
      wait(3400)
      fireEvent.pointerDown(document.body)
    }
    expect(loadSave().trips).toBe(0)
    wait(8100)
    expect(loadSave().trips).toBe(1)
  })
})

describe('a friend who comes to play', () => {
  const comeHome = (trips: number) => {
    start({ trips, step: 2, round: { ...ROUND, places: ['rain'], shelf: ['stairs', 'umbrella'] } })
    press(TOOL_NAMES.umbrella)
    wait(ACT + 2500 + 1500)
  }
  const friends = () => [...document.querySelectorAll('.friend-touch')].map((each) => each.getAttribute('aria-label'))

  it('comes after the gift, and the others are there already', () => {
    comeHome(2)
    expect(friends()).toEqual(['ひよこ', 'うさぎ'])
    wait(4000)
    expect(friends()).toEqual(['ひよこ', 'うさぎ', 'こいぬ'])
    expect(document.querySelector('.visitor')).toBeTruthy()
  })

  it('goes on once all have come: they take turns', () => {
    comeHome(11)
    expect(friends()).toHaveLength(10)
    wait(4000)
    expect(document.querySelector('.visitor button')!.getAttribute('aria-label')).toBe('ひよこ')
    expect(new Set(friends()).size).toBe(11)
  })
})

describe('the photo of a new way', () => {
  // Animations do not run here, so it stays as it begins. Where they are switched off for the
  // first scene, it would be there as it ends: gone again, and nobody has seen it.
  it('begins to appear in the very first scene too', () => {
    start()
    expect(document.querySelector<HTMLElement>('.round')!.style.transform).toBe('none')
    use('boat')
    for (let i = 0; i < 80 && !document.querySelector('.new-photo'); i++) wait(100)
    expect(document.querySelector<HTMLElement>('.new-photo')!.style.transform).toContain('rotate(-12deg)')
  })
})

describe('a tool', () => {
  it('comes back to the shelf when it does not help, and so does the cat', () => {
    start(PAIR)
    const before = tools()
    const x = catX()
    use('stairs')
    expect(isBusy()).toBe(true)
    expect(tools()).toEqual([null, TOOL_NAMES.umbrella, TOOL_NAMES.boat])
    wait(1500)
    expect(catX()).not.toBe(x)
    wait(ACT)
    expect(isBusy()).toBe(false)
    expect(tools()).toEqual(before)
    expect(catX()).toBe(x)
  })

  it('is the only one in use', () => {
    start(PAIR)
    use('boat')
    fireEvent.click(screen.getByRole('button', { name: TOOL_NAMES.umbrella }))
    wait(500)
    fireEvent.click(screen.getByRole('button', { name: TOOL_NAMES.stairs }))
    expect(loadSave().round).toMatchObject({ used: ['boat'], slips: 0 })
  })

  it('stays behind after it has helped', () => {
    start(PAIR)
    use('boat')
    wait(ACT)
    expect(isBusy()).toBe(false)
    expect(tools()).toEqual([TOOL_NAMES.stairs, TOOL_NAMES.umbrella, null])
    expect(document.querySelectorAll('.mover.tool')).toHaveLength(1)
  })

  it('comes back with all the others when there is no way on', () => {
    start(PAIR)
    const x = catX()
    use('umbrella')
    wait(ACT)
    use('boat')
    // It is decided at once, and shown afterwards.
    expect(loadSave().round).toMatchObject({ used: [], returns: 1 })
    wait(ACT + 3000)
    expect(tools()).toEqual([TOOL_NAMES.stairs, TOOL_NAMES.umbrella, TOOL_NAMES.boat])
    expect(catX()).toBe(x)
    expect(document.querySelectorAll('.mover.tool')).toHaveLength(0)
    use('boat')
    wait(ACT)
    use('umbrella')
    wait(ACT + 2500)
    expect(loadSave().step).toBe(2)
  })

  it('shows a photo of every new way, but of no old one', () => {
    start({ ...PAIR, album: ['river:boat'] })
    use('boat')
    wait(ACT)
    expect(document.querySelector('.new-photo')).toBeNull()
    use('umbrella')
    wait(ACT)
    expect(document.querySelector('.new-photo')).toBeTruthy()
  })
})

it('goes on where it was left, with the used tool in its place', () => {
  start({ ...PAIR, round: { ...ROUND, used: ['boat'] } })
  expect(isBusy()).toBe(false)
  expect(tools()).toEqual([TOOL_NAMES.stairs, TOOL_NAMES.umbrella, null])
  expect(catX()).toBe(290)
  use('umbrella')
  wait(ACT + 2500)
  expect(loadSave().step).toBe(2)
})

it('helps only after two slips, and only with what leads home', () => {
  start(PAIR)
  const hints = () => [...document.querySelectorAll('.tool.hint')].map((b) => b.getAttribute('aria-label'))
  for (let i = 0; i < 2; i++) {
    expect(hints()).toEqual([])
    use('stairs')
    wait(ACT)
  }
  expect(goodChoices(ROUND)).toEqual(['boat'])
  expect(hints()).toEqual([TOOL_NAMES.boat])
})

it('points at all the tools alike when nothing happens, and goes away with a touch', () => {
  start()
  expect(document.querySelector('.guide-hand')).toBeNull()
  wait(2100)
  expect(document.querySelector('.guide-hand')).toBeTruthy()
  fireEvent.pointerDown(document.body)
  expect(document.querySelector('.guide-hand')).toBeNull()
})

it('tells nothing with words while she is on her way', () => {
  start(PAIR)
  const words = () => [...document.querySelectorAll('.trip *')].flatMap((e) => [...e.childNodes]).filter((n) => n.nodeType === Node.TEXT_NODE && /[\p{L}\p{N}]/u.test(n.textContent ?? ''))
  expect(words()).toEqual([])
  use('boat')
  wait(ACT)
  expect(words()).toEqual([])
})

it('lets her be touched at any time', () => {
  start(PAIR)
  const before = storage.get(SAVE_KEY)
  press(S.cat)
  use('boat')
  press(S.cat)
  wait(ACT)
  expect(storage.get(SAVE_KEY)).not.toBe(before)
  expect(loadSave().round!.used).toEqual(['boat'])
})

describe('the album', () => {
  it('has a frame for all the ways, and shows the known ones again', () => {
    storage.set(SAVE_KEY, JSON.stringify({ ...emptySave(), album: ['river:boat', 'hole:balloon'] }))
    render(<App />)
    press(S.album)
    expect(document.querySelectorAll('.frame')).toHaveLength(16)
    expect(screen.getAllByRole('img', { name: S.unknown })).toHaveLength(14)
    press(wayName('hole', 'balloon'))
    expect(document.querySelector('.replay')).toBeTruthy()
    wait(1000)
    expect(document.querySelector('.replay')).toBeTruthy()
    wait(ACT + 2000)
    expect(document.querySelector('.replay')).toBeNull()
    press(wayName('river', 'boat'))
    press(S.close)
    expect(document.querySelector('.replay')).toBeNull()
    press(S.home)
    expect(button(S.play)).toBeTruthy()
  })

  it('throws petals when it is full', () => {
    storage.set(SAVE_KEY, JSON.stringify({ ...emptySave(), album: WAYS.map(({ way }) => way) }))
    render(<App />)
    press(S.album)
    expect(document.querySelector('.petals')).toBeTruthy()
    expect(screen.queryByRole('img', { name: S.unknown })).toBeNull()
  })
})
