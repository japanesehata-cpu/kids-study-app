import { bell, playTones, step, type Tone } from '../lib/audio'
import { hushBgm } from '../lib/bgm'
import type { Drop } from '../rules/colors'

const tri = (freq: number, to: number, at: number, length: number, volume = 0.08): Tone => ({ freq, to, at, length, volume, type: 'triangle' })

/** Every bottle has its own height, so that a mix can be heard too. */
const HEIGHT: Record<Drop, number> = { red: 5, blue: 7, yellow: 9, white: 11 }

/** A drop that falls into water. */
export function playDrop(drop: Drop): void {
  const freq = step(HEIGHT[drop])
  playTones([{ freq: freq * 0.8, to: freq * 1.7, length: 0.09, volume: 0.12 }, bell(HEIGHT[drop] + 5, 0.07, 0.45, 0.07)])
}

/** The same the other way round. */
export function playBack(drop: Drop): void {
  const freq = step(HEIGHT[drop])
  playTones([{ freq: freq * 1.5, to: freq * 0.7, length: 0.12, volume: 0.09 }])
}

export const playChoose = (): void => playTones([bell(12, 0, 0.25, 0.06), bell(14, 0.06, 0.3, 0.05)])
/** "No room": two soft knocks. */
export const playFull = (): void => playTones([tri(300, 240, 0, 0.07, 0.09), tri(300, 240, 0.11, 0.07, 0.08)])
/** "Hm?", rising and friendly. */
export const playNotYet = (): void => playTones([tri(440, 460, 0, 0.16, 0.09), tri(500, 700, 0.2, 0.26, 0.09)])

export function playDone(): void {
  hushBgm(2.6)
  playTones([5, 7, 9, 10, 12, 14, 15].map((n, i) => bell(n, i * 0.1, i === 6 ? 1.5 : 0.45, 0.1)))
}

/** A new color in the book. */
export const playNews = (): void => playTones([12, 15, 17, 20].map((n, i) => bell(n, i * 0.12, i === 3 ? 1.3 : 0.5, 0.08)))
export const playSpin = (): void => playTones([10, 12, 14, 15, 17].map((n, i) => bell(n, i * 0.07, 0.35, 0.06)))
export const playGift = (): void => playTones([9, 12, 14, 17, 19, 21].map((n, i) => bell(n, i * 0.1, i === 5 ? 1.5 : 0.4, 0.08)))

/** One more dress on the count, a step higher each time. */
export const playCount = (step: number): void => playTones([bell(5 + step * 2, 0, 0.5, 0.1), bell(12 + step * 2, 0.05, 0.4, 0.035)])

export function playTotal(record: boolean): void {
  playTones([5, 7, 9].map((n, i) => bell(n, i * 0.09, 0.8, 0.09)))
  if (record) playTones([12, 16, 19, 21, 24].map((n, i) => bell(n, 0.35 + i * 0.08, 0.9, 0.06)))
}

/** Somebody comes through the door. */
export const playArrival = (): void => playTones([7, 9, 12, 14, 12, 17].map((n, i) => bell(n, i * 0.13, i === 5 ? 1.3 : 0.4, 0.09)))
