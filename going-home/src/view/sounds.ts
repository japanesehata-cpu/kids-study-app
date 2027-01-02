import { bell, playTones, type Tone } from '../lib/audio'
import { hushBgm } from '../lib/bgm'
import type { Sound } from './motion/acts'

const tri = (freq: number, to: number, at: number, length: number, volume = 0.08): Tone => ({ freq, to, at, length, volume, type: 'triangle' })
const patter = (count: number, every: number): Tone[] => Array.from({ length: count }, (_, i) => tri(i % 2 ? 300 : 260, 200, i * every, 0.05, 0.06))

/* All of it synthesized. What did not work sounds funny, never like a buzzer. */
const SOUNDS: Record<Sound, Tone[]> = {
  place: [tri(240, 150, 0, 0.1, 0.13), bell(9, 0.02, 0.3, 0.05)],
  hop: [tri(320, 640, 0, 0.14)],
  steps: patter(5, 0.16),
  stair: [tri(420, 300, 0, 0.06, 0.07), bell(7, 0, 0.15, 0.03)],
  /** A plop and bubbles. */
  splash: [{ freq: 620, to: 140, length: 0.16, volume: 0.13 }, ...[0.18, 0.28, 0.36, 0.52, 0.6].map((at, i): Tone => ({ freq: 420 + i * 90, to: 760 + i * 110, at, length: 0.07, volume: 0.07 }))],
  boing: [tri(160, 620, 0, 0.16, 0.13), tri(620, 300, 0.16, 0.12, 0.09), tri(300, 540, 0.28, 0.12, 0.07), tri(540, 380, 0.4, 0.1, 0.05)],
  /** A hollow knock, and little stars. */
  bump: [tri(210, 120, 0, 0.12, 0.15), ...[17, 15, 17, 15, 17].map((n, i) => bell(n, 0.2 + i * 0.13, 0.25, 0.03))],
  float: [5, 7, 9, 10, 12, 14, 15].map((n, i) => bell(n, i * 0.14, 0.7, 0.05)),
  glide: [14, 12, 10, 12, 10, 9, 7].map((n, i) => bell(n, i * 0.18, 0.6, 0.05)),
  slide: [{ freq: 1100, to: 330, length: 0.55, volume: 0.07 }],
  grow: [0, 1, 2, 3, 4, 5, 6, 7].map((i) => tri(300 + i * 70, 380 + i * 90, i * 0.11, 0.1, 0.07)),
  shrink: [{ freq: 900, to: 220, length: 0.45, volume: 0.07, type: 'triangle' }],
  rock: [0, 0.4, 0.8, 1.2].map((at, i) => tri(i % 2 ? 330 : 270, i % 2 ? 280 : 320, at, 0.3, 0.05)),
  wet: [0, 0.07, 0.15, 0.2, 0.29, 0.36].map((at, i): Tone => ({ freq: 1200 - (i % 3) * 180, to: 700, at, length: 0.05, volume: 0.05 })),
  shake: [0, 0.07, 0.14, 0.21, 0.28, 0.35, 0.42].map((at, i) => tri(i % 2 ? 520 : 420, i % 2 ? 420 : 520, at, 0.06, 0.06)),
  teeter: [0, 0.24, 0.48, 0.72].map((at, i) => tri(i % 2 ? 620 : 480, i % 2 ? 480 : 640, at, 0.2, 0.07)),
  /** "Hm?", rising and friendly. */
  wonder: [tri(480, 500, 0, 0.12, 0.09), tri(520, 760, 0.15, 0.2, 0.09)],
  cross: [10, 12, 14, 17].map((n, i) => bell(n, i * 0.1, i === 3 ? 0.9 : 0.35, 0.09)),
  glow: [14, 16, 18, 19].map((n, i) => bell(n, i * 0.08, 0.5, 0.06)),
  back: [12, 10, 9, 7, 5].map((n, i) => bell(n, i * 0.12, 0.3, 0.05)),
}

export const play = (sound: Sound): void => playTones(SOUNDS[sound])

/** A small, high meow. */
export function playMeow(): void {
  playTones([tri(620, 980, 0, 0.12, 0.1), tri(980, 640, 0.12, 0.26, 0.09)])
}

/** The shutter, and something new for the album. */
export function playPhoto(): void {
  playTones([{ freq: 2200, to: 1500, length: 0.03, volume: 0.05, type: 'triangle' }, { freq: 1500, to: 900, at: 0.06, length: 0.03, volume: 0.05, type: 'triangle' }, bell(15, 0.16, 0.6, 0.07), bell(17, 0.26, 0.9, 0.07)])
}

export function playHome(): void {
  hushBgm(4)
  playTones([7, 9, 10, 12, 10, 12, 14, 15, 17].map((n, i) => bell(n, i * 0.16, i === 8 ? 1.6 : 0.45, 0.1)))
}

/** Small hops on the grass, and a greeting. */
export function playVisitor(ms: number): void {
  const hops = Math.round(ms / 260)
  playTones([
    ...Array.from({ length: hops }, (_, i) => tri(380 + i * 30, 540 + i * 30, i * 0.26, 0.08, 0.06)),
    ...[12, 14, 16, 19].map((n, i) => bell(n, ms / 1000 + i * 0.1, i === 3 ? 1.1 : 0.4, 0.08)),
  ])
}

/** Everybody on a note of their own. */
export function playFriend(index: number): void {
  const n = 8 + (index % 7)
  playTones([tri(340, 680, 0, 0.13, 0.07), bell(n, 0.08, 0.4, 0.08), bell(n + 2, 0.2, 0.6, 0.08)])
}

export function playGift(): void {
  playTones([12, 14, 15, 17, 19].map((n, i) => bell(n, i * 0.09, i === 4 ? 1.2 : 0.4, 0.08)))
}
