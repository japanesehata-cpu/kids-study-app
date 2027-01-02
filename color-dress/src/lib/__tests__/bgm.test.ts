// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { stubStorage } from './memoryStorage'

const played: { freq: number; at: number }[] = []
let now = 0

vi.mock('../audio', async (load) => {
  const gain = { value: 0, setValueAtTime: () => {}, linearRampToValueAtTime: () => {}, exponentialRampToValueAtTime: () => {}, setTargetAtTime: () => {}, cancelScheduledValues: () => {} }
  const node = (ctx: object) => ({ context: ctx, gain, connect: (next: object) => next })
  const ctx = {
    state: 'running',
    get currentTime() {
      return now
    },
    createGain: () => node(ctx),
    createOscillator: () => {
      const frequency = { value: 0 }
      return { ...node(ctx), frequency, start: (at: number) => void played.push({ freq: frequency.value, at }), stop: () => {} }
    },
  }
  return { ...(await load<object>()), getContext: () => ctx, getRoom: () => node(ctx) }
})

beforeEach(() => {
  stubStorage()
  vi.useFakeTimers()
})
afterEach(() => void vi.useRealTimers())

const run = (seconds: number) => {
  for (let t = 0; t < seconds; t += 0.1) {
    now += 0.1
    vi.advanceTimersByTime(100)
  }
}

it('changes the song at once, from its beginning, and goes round and round', async () => {
  const { initSound, setSong } = await import('../bgm')
  const { WALTZ, WORKSHOP, notesOf } = await import('../song')
  initSound()
  expect(played).toEqual([])
  window.dispatchEvent(new Event('pointerdown'))
  run(3)
  expect(played[0].freq).toBe(notesOf(WORKSHOP)[0].freq)
  const count = played.length
  const change = now
  setSong('ball')
  run(40)
  const ball = played.slice(count)
  expect(ball[0].freq).toBe(notesOf(WALTZ)[0].freq)
  expect(ball[0].at - change).toBeCloseTo(0.9)
  // 40 seconds are more than two rounds, without a gap or a rush.
  expect(ball.length).toBeGreaterThan(notesOf(WALTZ).length * 2 * 2)
  const times = [...new Set(ball.map(({ at }) => at))]
  expect(Math.max(...times.slice(1).map((at, i) => at - times[i]))).toBeLessThan(1.1)
})
