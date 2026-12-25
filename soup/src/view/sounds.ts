import { bell, playTones, type Tone } from '../lib/audio'
import { hushBgm } from '../lib/bgm'
import type { Species } from '../rules/friends'

export function playHold(): void {
  playTones([{ freq: 520, to: 700, length: 0.08, volume: 0.05 }])
}

/** Climbs with every ingredient, so that "nearly full" can be heard. */
export function playPlop(count: number): void {
  playTones([{ freq: 640, to: 190, at: 0.26, length: 0.14, volume: 0.13 }, bell(3 + count * 2, 0.38, 0.45, 0.1)])
}

export function playStir(progress: number): void {
  playTones([{ freq: 260 + progress * 160, to: 320 + progress * 220, length: 0.12, volume: 0.05 }, bell(Math.round(2 + progress * 9), 0.02, 0.3, 0.06)])
}

/** The pot, poked while it waits for ingredients. */
export function playBubble(): void {
  playTones([{ freq: 240, to: 420, length: 0.12, volume: 0.13 }, { freq: 330, to: 560, at: 0.13, length: 0.1, volume: 0.1 }])
}

/** ココ, tickled. */
export function playGiggle(): void {
  playTones([0, 0.11, 0.22, 0.33].map((at, i) => ({ freq: 780 - i * 40, to: 960 - i * 40, at, length: 0.08, volume: 0.08, type: 'triangle' as const })))
}

// Gentle cries, all synthesized; none of them sounds sad.
const CRIES: Record<Species, Tone[]> = {
  rabbit: [{ freq: 900, to: 1250, length: 0.09, volume: 0.09 }, { freq: 950, to: 1350, at: 0.13, length: 0.1, volume: 0.09 }],
  kitten: [{ freq: 620, to: 940, length: 0.16, volume: 0.08, type: 'triangle' }, { freq: 940, to: 560, at: 0.15, length: 0.26, volume: 0.08, type: 'triangle' }],
  bear: [{ freq: 250, to: 330, length: 0.18, volume: 0.13, type: 'triangle' }, { freq: 330, to: 240, at: 0.2, length: 0.24, volume: 0.13, type: 'triangle' }],
  squirrel: [0, 0.08, 0.16].map((at) => ({ freq: 1200, to: 1500, at, length: 0.05, volume: 0.08 })),
  chick: [{ freq: 1700, to: 2200, length: 0.07, volume: 0.06 }, { freq: 1700, to: 2300, at: 0.14, length: 0.08, volume: 0.06 }],
  unicorn: [bell(10, 0, 0.3, 0.08), bell(12, 0.09, 0.3, 0.08), bell(14, 0.18, 0.5, 0.08)],
}

const later = (tones: Tone[], by: number) => tones.map((t) => ({ ...t, at: (t.at ?? 0) + by }))

export function playCry(species: Species): void {
  playTones(CRIES[species])
}

export function playReveal(species: Species, granted: boolean): void {
  playTones([0, 0.12, 0.24, 0.36].map((at, i) => ({ freq: 180 + i * 40, to: 260 + i * 50, at, length: 0.09, volume: 0.1 })))
  playTones([5, 7, 9, 12].map((n, i) => bell(n, 0.6 + i * 0.07, 0.7, 0.1)))
  playTones(later(CRIES[species], 1.05))
  if (!granted) return
  hushBgm(3.4)
  const tune = [10, 9, 10, 12, 14, 12, 15]
  playTones(tune.map((n, i) => bell(n, 1.4 + i * 0.17, i === tune.length - 1 ? 1.4 : 0.4, 0.11)))
  playTones([0, 5, 7].map((n) => bell(n, 1.4 + 6 * 0.17, 1.6, 0.07)))
}

export function playNewIngredients(): void {
  playTones([7, 9, 12, 14, 17].map((n, i) => bell(n, 0.3 + i * 0.1, 0.5, 0.07)))
}
