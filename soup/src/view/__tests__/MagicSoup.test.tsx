// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { stubStorage } from '../../lib/__tests__/memoryStorage'
import type { Ingredient } from '../../rules/ingredients'
import { SAVE_KEY, emptySave, type Save } from '../../state/save'
import { MagicSoup } from '../MagicSoup'

let stored: Map<string, string>
beforeEach(() => {
  stored = stubStorage()
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

const saved = (): Save => JSON.parse(stored.get(SAVE_KEY)!)
const button = (name: string) => screen.getByRole('button', { name })
/** A finger's tap, with the click that browsers send after it. */
function tap(el: HTMLElement, pointerId = 1) {
  const at = { pointerId, clientX: 100, clientY: 100 }
  fireEvent.pointerDown(el, at)
  fireEvent.pointerUp(el, at)
  fireEvent.click(el)
}
const times = (n: number, f: () => void) => Array.from({ length: n }).forEach(f)

it('makes a whole soup with taps alone, each counted once', () => {
  render(<MagicSoup onHome={() => {}} />)
  tap(button('にんじん'))
  expect(saved().pot).toEqual(['carrot'])
  tap(button('ほし'))
  tap(button('かんむり'))
  times(4, () => tap(button('おなべ')))
  expect(saved().friends).toHaveLength(0)
  tap(button('おなべ'))
  expect(saved().friends).toMatchObject([{ species: 'rabbit', ingredients: ['carrot', 'star', 'crown'] }])
  expect(button('うさぎ（にんじん・ほし・かんむり）')).toBeTruthy()

  // The way on appears only once the friend has arrived.
  expect(screen.queryByRole('button', { name: 'スープを つくる' })).toBeNull()
  expect(screen.queryByRole('button', { name: 'おしろへ いく' })).toBeNull()
  act(() => vi.advanceTimersByTime(1600))
  // Somebody new: first the rabbit moves into the castle.
  tap(button('おしろへ いく'))
  expect(button('うさぎ')).toBeTruthy()
  tap(button('スープを つくる'))
  tap(button('たまご'))
  expect(saved().pot).toEqual(['egg'])
})

it('shows only those moving in who have not lived in the castle yet', () => {
  stored.set(SAVE_KEY, JSON.stringify({ ...emptySave(), friends: [resident], totalFriends: 1 }))
  const { container } = render(<MagicSoup onHome={() => {}} />)
  const cook = (treat: string) => {
    for (const name of [treat, 'ほし', 'ほし']) tap(button(name))
    times(5, () => tap(button('おなべ')))
    act(() => vi.advanceTimersByTime(1600))
  }
  // The bear only changes clothes.
  cook('はちみつ')
  tap(button('スープを つくる'))
  cook('ほね')
  tap(button('おしろへ いく'))
  expect(button('こいぬ')).toBeTruthy()
  expect(container.querySelector('.soup-party')).not.toBeNull()
  // Once only: after a look into another room, it is at home.
  tap(button('まえの へや'))
  tap(button('つぎの へや'))
  expect(container.querySelector('.soup-party')).toBeNull()
})

it('stirs by drawing on the pot, and keeps what was stirred when the finger lifts', () => {
  stored.set(SAVE_KEY, JSON.stringify({ ...emptySave(), pot: ['egg', 'star', 'drop'] }))
  render(<MagicSoup onHome={() => {}} />)
  const draw = (distance: number) => {
    const pot = button('おなべ')
    fireEvent.pointerDown(pot, { pointerId: 1, clientX: 0, clientY: 0 })
    fireEvent.pointerMove(pot, { pointerId: 1, clientX: distance, clientY: 0 })
    fireEvent.pointerUp(pot, { pointerId: 1, clientX: distance, clientY: 0 })
  }
  draw(500)
  expect(saved().friends).toHaveLength(0)
  draw(500)
  expect(saved().friends).toHaveLength(1)
})

it('returns an ingredient that is let go away from the pot', () => {
  render(<MagicSoup onHome={() => {}} />)
  const item = button('にんじん')
  // jsdom has no layout: put the pot far from the shelf.
  vi.spyOn(button('おなべ'), 'getBoundingClientRect').mockReturnValue(new DOMRect(1000, 1000, 100, 100))
  fireEvent.pointerDown(item, { pointerId: 1, clientX: 0, clientY: 0 })
  fireEvent.pointerMove(item, { pointerId: 1, clientX: 60, clientY: 0 })
  fireEvent.pointerUp(item, { pointerId: 1, clientX: 60, clientY: 0 })
  expect(saved().pot).toEqual([])
})

it('takes taps that slip, for the ingredients, the pot and the buttons', () => {
  render(<MagicSoup onHome={() => {}} />)
  vi.spyOn(button('おなべ'), 'getBoundingClientRect').mockReturnValue(new DOMRect(1000, 1000, 200, 100))
  // Browsers send no click after a finger that moved this far.
  const slip = (el: HTMLElement) => {
    fireEvent.pointerDown(el, { pointerId: 1, clientX: 0, clientY: 0 })
    fireEvent.pointerMove(el, { pointerId: 1, clientX: 30, clientY: 0 })
    fireEvent.pointerUp(el, { pointerId: 1, clientX: 30, clientY: 0 })
  }
  slip(button('にんじん'))
  slip(button('ほし'))
  slip(button('しずく'))
  expect(saved().pot).toHaveLength(3)
  times(4, () => slip(button('おなべ')))
  expect(saved().friends).toHaveLength(0)
  slip(button('おなべ'))
  expect(saved().friends).toHaveLength(1)
  act(() => vi.advanceTimersByTime(1600))
  slip(button('おしろへ いく'))
  act(() => vi.advanceTimersByTime(100))
  expect(button('うさぎ')).toBeTruthy()
})

it('lets one hand play while a finger of the other rests on the screen', () => {
  const clock = vi.spyOn(performance, 'now').mockReturnValue(1000)
  render(<MagicSoup onHome={() => {}} />)
  const at = { pointerId: 9, clientX: 0, clientY: 0 }
  tap(button('たまご'))
  const resting = button('いちご')
  fireEvent.pointerDown(resting, at)
  tap(button('しずく'))
  expect(saved().pot).toEqual(['egg', 'drop'])
  // It was holding the phone: lifting it is no tap.
  clock.mockReturnValue(3000)
  fireEvent.pointerUp(resting, at)
  expect(saved().pot).toEqual(['egg', 'drop'])
  tap(button('ほし'))

  fireEvent.pointerDown(button('おなべ'), at)
  times(5, () => tap(button('おなべ')))
  expect(saved().friends).toHaveLength(1)
  clock.mockRestore()
})

it('keeps carrying when other fingers touch the screen', () => {
  render(<MagicSoup onHome={() => {}} />)
  tap(button('たまご'))
  const item = button('いちご')
  fireEvent.pointerDown(item, { pointerId: 1, clientX: 0, clientY: 0 })
  fireEvent.pointerMove(item, { pointerId: 1, clientX: 60, clientY: 0 })
  tap(item, 2)
  expect(saved().pot).toEqual(['egg'])
  tap(button('しずく'), 2)
  // Without layout everything is at 0,0, so any drop lands in the pot.
  fireEvent.pointerUp(item, { pointerId: 1, clientX: 60, clientY: 0 })
  expect(saved().pot).toEqual(['egg', 'drop', 'strawberry'])
})

it('lets the animal look out as soon as it has its treat, and changes the shelf', () => {
  const { container } = render(<MagicSoup onHome={() => {}} />)
  const shown = () => [...container.querySelectorAll<HTMLElement>('[data-ingredient]')].map((e) => e.dataset.ingredient)
  const closed = () => container.querySelector<HTMLElement>('.soup-shelves')!.style.pointerEvents === 'none'
  expect(shown()).toEqual(['carrot', 'egg', 'honey', 'fish', 'bone', 'acorn'])
  expect(container.querySelector('.soup-peek')).toBeNull()
  act(() => vi.advanceTimersByTime(450))
  expect(closed()).toBe(false)
  tap(button('おさかな'))
  expect(container.querySelector<HTMLElement>('.soup-peek')!.dataset.animal).toBe('kitten')
  expect(shown()).toEqual(['strawberry', 'drop', 'star', 'flower', 'crown', 'ribbon'])
  // A finger that goes on tapping must not dress it at once.
  expect(closed()).toBe(true)
  act(() => vi.advanceTimersByTime(450))
  expect(closed()).toBe(false)
})

it('shows the hand only when no finger is busy', () => {
  stored.set(SAVE_KEY, JSON.stringify({ ...emptySave(), guideDone: true }))
  const { container } = render(<MagicSoup onHome={() => {}} />)
  const item = button('にんじん')
  fireEvent.pointerDown(item, { pointerId: 1, clientX: 0, clientY: 0 })
  for (let i = 1; i <= 10; i++) {
    act(() => vi.advanceTimersByTime(1000))
    fireEvent.pointerMove(item, { pointerId: 1, clientX: i * 5, clientY: 0 })
  }
  expect(container.querySelector('.soup-hand')).toBeNull()
  act(() => vi.advanceTimersByTime(5100))
  expect(container.querySelector('.soup-hand')).not.toBeNull()
})

const resident = { species: 'bear' as const, ingredients: ['star', 'drop', 'crown'] as Ingredient[], x: 0.5, y: 0.5 }

it('brings the new ingredients out with the next soup, also after leaving in between', () => {
  const start = { ...emptySave(), friends: [resident], totalFriends: 4, pot: ['egg', 'star', 'drop'] }
  stored.set(SAVE_KEY, JSON.stringify(start))
  const first = render(<MagicSoup onHome={() => {}} />)
  times(5, () => tap(button('おなべ')))
  expect(first.container.querySelectorAll('[data-ingredient]')).toHaveLength(6)
  first.unmount()
  const { container } = render(<MagicSoup onHome={() => {}} />)
  const arriving = (id: string) => container.querySelector<HTMLElement>(`[data-ingredient=${id}]`)!.parentElement!.style.transform.includes('translateY(-260px)')
  expect(arriving('ice')).toBe(true)
  expect(arriving('egg')).toBe(false)
  // The finery arrives when its own shelf is out, also after a look into the castle.
  tap(button('おしろ'))
  tap(button('スープを つくる'))
  tap(button('こおり'))
  expect(arriving('lemon')).toBe(true)
  expect(arriving('star')).toBe(false)
})

it('moves friends in the castle, also after changing rooms while holding one', () => {
  const friends = [resident, { ...resident, species: 'puppy' as const }]
  stored.set(SAVE_KEY, JSON.stringify({ ...emptySave(), friends, totalFriends: 7 }))
  const { container } = render(<MagicSoup start="castle" onHome={() => {}} />)
  const floor = new DOMRect(0, 0, 400, 400)
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(floor)
  const friend = () => container.querySelector<HTMLElement>('.soup-resident')!
  expect(button('こいぬ')).toBeTruthy()
  fireEvent.pointerDown(friend(), { pointerId: 1, clientX: 0, clientY: 0 })
  fireEvent.click(button('まえの へや'))
  expect(button('くま')).toBeTruthy()
  fireEvent.pointerDown(friend(), { pointerId: 2, clientX: 0, clientY: 0 })
  fireEvent.pointerMove(friend(), { pointerId: 2, clientX: 80, clientY: 60 })
  fireEvent.pointerUp(friend(), { pointerId: 2, clientX: 80, clientY: 60 })
  expect(saved().friends[0]).not.toMatchObject({ x: 0.5, y: 0.5 })
  expect(saved().friends[1]).toMatchObject({ x: 0.5, y: 0.5 })
  vi.restoreAllMocks()
})

it('keeps a seat for everybody, with what they love as soon as that is on the shelf', () => {
  stored.set(SAVE_KEY, JSON.stringify({ ...emptySave(), friends: [{ ...resident, species: 'puppy' }], totalFriends: 1 }))
  const { container } = render(<MagicSoup start="castle" onHome={() => {}} />)
  const seats = () => [...container.querySelectorAll('.soup-seat')].map((e) => e.getAttribute('aria-label'))
  expect(seats()).toEqual(['どんぐりが すきな こ', 'クッション', 'クッション'])
  // Nobody can come into the third room yet, so it is not shown.
  tap(button('つぎの へや'))
  expect(seats()).toEqual(['いちごが すきな こ', 'しずくが すきな こ', 'ほしが すきな こ', 'おはなが すきな こ'])
  tap(button('つぎの へや'))
  expect(container.querySelector('.soup-arrow.gone')!.getAttribute('aria-label')).toBe('つぎの へや')
})

it('celebrates a room in which everybody has come', () => {
  const room = (['rabbit', 'chick', 'bear'] as const).map((species) => ({ ...resident, species }))
  const show = (friends: Save['friends']) => {
    stored.set(SAVE_KEY, JSON.stringify({ ...emptySave(), friends, totalFriends: 9 }))
    return render(<MagicSoup start="castle" onHome={() => {}} />)
  }
  const { container, unmount } = show(room)
  expect(container.querySelector('.soup-party')).toBeNull()
  unmount()
  expect(show([...room, { ...resident, species: 'kitten' }]).container.querySelector('.soup-party')).not.toBeNull()
})

it('lets a customer wait for an animal in the finery she loves, and move into the castle', () => {
  const rabbit = { ...resident, species: 'rabbit' as const, ingredients: ['carrot', 'star', 'drop'] as Ingredient[] }
  const wish: Save['wish'] = { wanted: ['carrot', 'crown', 'crown'], misses: 0 }
  stored.set(SAVE_KEY, JSON.stringify({ ...emptySave(), friends: [rabbit], totalFriends: 4, wish }))
  render(<MagicSoup onHome={() => {}} />)
  expect(button('おひめさま')).toBeTruthy()
  expect(screen.getByRole('img', { name: 'あいたいな：うさぎ（にんじん・かんむり・かんむり）' })).toBeTruthy()
  for (const name of ['にんじん', 'かんむり', 'かんむり']) tap(button(name))
  times(5, () => tap(button('おなべ')))
  expect(saved()).toMatchObject({ wish: null, friends: [{ species: 'rabbit' }, { species: 'smallPrincess' }] })
  // She is still there to celebrate.
  expect(button('おひめさま')).toBeTruthy()
})

it('counts on the fingers of the princess, who cheers when the friend comes', () => {
  const { container } = render(<MagicSoup onHome={() => {}} />)
  const pose = () => [...container.querySelectorAll('.soup-princess image')].filter((i) => i.getAttribute('opacity') === '1').map((i) => i.getAttribute('href')!.split('/').pop())
  expect(pose()).toEqual(['princess.webp'])
  for (const [i, name] of ['にんじん', 'ほし', 'かんむり'].entries()) {
    tap(button(name))
    expect(pose()).toEqual([`princess-${i + 1}.webp`])
  }
  times(5, () => tap(button('おなべ')))
  expect(pose()).toEqual(['princess-joy.webp'])
})

it('falls back to the drawings when pictures cannot be loaded', () => {
  const { container } = render(<MagicSoup onHome={() => {}} />)
  const carrot = container.querySelector('[data-ingredient=carrot]')!
  fireEvent.error(carrot.querySelector('img')!)
  expect(carrot.textContent).toBe('🥕')
  tap(button('にんじん'))
  const star = () => container.querySelector('[data-ingredient=star]')!
  expect(star().querySelector('svg')).toBeNull()
  fireEvent.error(star().querySelector('img')!)
  expect(star().querySelector('img')).toBeNull()
  expect(star().querySelector('svg')).not.toBeNull()
  fireEvent.error(container.querySelector('.soup-princess image')!)
  expect(container.querySelector('.soup-princess image')).toBeNull()
  expect(container.querySelector('.soup-princess svg')).not.toBeNull()
  fireEvent.error(container.querySelector('.soup-pot image')!)
  expect(container.querySelector('.soup-pot image')).toBeNull()
  expect(container.querySelector('.soup-pot .soup-liquid')).not.toBeNull()
  const home = button('おうち')
  fireEvent.error(home.querySelector('img')!)
  expect(home.textContent).toBe('🏠')
  tap(button('ほし'))
  expect(saved().pot).toEqual(['carrot', 'star'])
})

it('paints the animal of the treat in the finery, and nobody else', () => {
  const cook = (names: string[]) => {
    names.forEach((name) => tap(button(name)))
    times(5, () => tap(button('おなべ')))
  }
  const { container } = render(<MagicSoup onHome={() => {}} />)
  const shown = () => [...container.querySelectorAll('.soup-arrival-friend')].map((e) => e.querySelector('.friend img')!.getAttribute('src')!.split('/').pop())
  cook(['たまご', 'おはな', 'かんむり'])
  expect(shown()).toEqual(['friend-chick.webp'])
  const pieces = [...container.querySelectorAll('.soup-arrival-friend > .soup-friend-art:first-child image')].map((i) => i.getAttribute('href')!.split('/').pop())
  expect(new Set(pieces)).toEqual(new Set(['flower.webp', 'crown.webp']))
  act(() => vi.advanceTimersByTime(1600))
  tap(button('おしろへ いく'))
  tap(button('スープを つくる'))
  cook(['にんじん', 'ほし', 'ほし'])
  expect(shown()).toEqual(['friend-rabbit.webp'])
  // Without its picture, there is still somebody.
  container.querySelectorAll('.soup-arrival .friend img').forEach((img) => fireEvent.error(img))
  expect(container.querySelector('.soup-arrival .friend')).toBeNull()
  expect(container.querySelector('.soup-arrival-friend svg')).not.toBeNull()
})

it('works by clicks without touches, as VoiceOver sends them', () => {
  render(<MagicSoup onHome={() => {}} />)
  fireEvent.click(button('にんじん'))
  times(2, () => fireEvent.click(button('リボン')))
  times(5, () => fireEvent.click(button('おなべ')))
  expect(saved().friends).toHaveLength(1)
})

it('shows no words or digits in the kitchen and the castle', () => {
  const { container } = render(<MagicSoup onHome={() => {}} />)
  const text = /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}\p{Script=Latin}\d]/u
  expect(container.textContent).not.toMatch(text)
  tap(button('おしろ'))
  expect(container.textContent).not.toMatch(text)
})
