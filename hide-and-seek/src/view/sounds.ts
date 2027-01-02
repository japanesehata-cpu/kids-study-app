import { bell, playTones, type Tone } from '../lib/audio'
import { hushBgm } from '../lib/bgm'
import { SPECIALS, isSpecial, type Animal, type Friend } from '../rules/friends'

const later = (tones: Tone[], by: number) => tones.map((t) => ({ ...t, at: (t.at ?? 0) + by }))

/** Leaves: many short, dry ticks. */
const leaves = (count: number, volume = 0.045): Tone[] =>
  Array.from({ length: count }, (_, i) => ({ freq: 1500 + ((i * 677) % 1400), to: 700 + ((i * 311) % 500), at: i * 0.045, length: 0.05, volume, type: 'triangle' }))

export function playRustle(): void {
  playTones(leaves(9))
}

/** Little feet running off to hide. */
export function playHide(): void {
  playTones(Array.from({ length: 6 }, (_, i) => ({ freq: 520 - i * 30, to: 380 - i * 20, at: i * 0.1, length: 0.06, volume: 0.06, type: 'triangle' as const })))
}

/** Something looks out. */
export function playPeek(): void {
  playTones([...leaves(4), bell(12, 0.18, 0.35, 0.07), bell(14, 0.28, 0.4, 0.07)])
}

/** "Hm?", rising and friendly: there is more to see now. */
export function playWonder(): void {
  playTones([
    ...leaves(6),
    { freq: 480, to: 500, at: 0.3, length: 0.12, volume: 0.09, type: 'triangle' },
    { freq: 520, to: 760, at: 0.45, length: 0.2, volume: 0.09, type: 'triangle' },
  ])
}

/** Brighter and longer when the first clue was enough. */
export function playFound(friend: Friend, atOnce: boolean): void {
  playTones([{ freq: 320, to: 860, length: 0.22, volume: 0.09, type: 'triangle' }])
  hushBgm(atOnce ? 3 : 2)
  const tune = atOnce ? [10, 12, 14, 12, 15] : [10, 12, 14]
  playTones(tune.map((n, i) => bell(n, 0.25 + i * 0.15, i === tune.length - 1 ? 1.2 : 0.4, 0.09)))
  // After ココ has said who it is.
  playCry(friend, 2.1)
}

/** ばあ！ Each one a step higher than the last. */
export function playPop(index: number, friend: Friend): void {
  playTones([{ freq: 340, to: 900, length: 0.18, volume: 0.09, type: 'triangle' }, bell(8 + index * 2, 0.16, 0.6, 0.1)])
  playCry(friend, 0.55)
}

/** Small hops over the grass, and a little bell on arriving. */
export function playMoveIn(ms: number): void {
  const steps = Math.round(ms / 225)
  playTones([
    ...Array.from({ length: steps }, (_, i) => ({ freq: 420 + i * 40, to: 560 + i * 40, at: i * 0.225, length: 0.07, volume: 0.06, type: 'triangle' as const })),
    bell(12, ms / 1000, 0.5, 0.08), bell(14, ms / 1000 + 0.1, 0.7, 0.08),
  ])
}

export function playDone(): void {
  hushBgm(2.6)
  playTones([7, 9, 10, 12, 14].map((n, i) => bell(n, i * 0.13, i === 4 ? 1.2 : 0.4, 0.1)))
}

// Gentle cries, all synthesized; none of them sounds sad.
const CRIES: Record<Animal, Tone[]> = {
  rabbit: [{ freq: 900, to: 1250, length: 0.09, volume: 0.09 }, { freq: 950, to: 1350, at: 0.13, length: 0.1, volume: 0.09 }],
  kitten: [{ freq: 620, to: 940, length: 0.16, volume: 0.08, type: 'triangle' }, { freq: 940, to: 560, at: 0.15, length: 0.26, volume: 0.08, type: 'triangle' }],
  bear: [{ freq: 250, to: 330, length: 0.18, volume: 0.13, type: 'triangle' }, { freq: 330, to: 240, at: 0.2, length: 0.24, volume: 0.13, type: 'triangle' }],
  squirrel: [0, 0.08, 0.16].map((at) => ({ freq: 1200, to: 1500, at, length: 0.05, volume: 0.08 })),
  chick: [{ freq: 1700, to: 2200, length: 0.07, volume: 0.06 }, { freq: 1700, to: 2300, at: 0.14, length: 0.08, volume: 0.06 }],
  unicorn: [bell(10, 0, 0.3, 0.08), bell(12, 0.09, 0.3, 0.08), bell(14, 0.18, 0.5, 0.08)],
  penguin: [{ freq: 520, to: 640, length: 0.1, volume: 0.09, type: 'triangle' }, { freq: 480, to: 700, at: 0.14, length: 0.16, volume: 0.09, type: 'triangle' }],
  owl: [{ freq: 440, to: 410, length: 0.14, volume: 0.13 }, { freq: 460, to: 390, at: 0.24, length: 0.34, volume: 0.13 }],
  sheep: [0, 0.09, 0.18, 0.27].map((at) => ({ freq: 560, to: 500, at, length: 0.09, volume: 0.08, type: 'triangle' as const })),
  lion: [{ freq: 220, to: 420, length: 0.22, volume: 0.12, type: 'triangle' }, { freq: 420, to: 260, at: 0.2, length: 0.3, volume: 0.12, type: 'triangle' }],
  dragon: [{ freq: 300, to: 780, length: 0.26, volume: 0.1, type: 'triangle' }, { freq: 780, to: 980, at: 0.26, length: 0.14, volume: 0.08, type: 'triangle' }],
  puppy: [{ freq: 480, to: 760, length: 0.08, volume: 0.11, type: 'triangle' }, { freq: 480, to: 780, at: 0.16, length: 0.09, volume: 0.11, type: 'triangle' }],
}

/** Little bells for the special friends, each on a note of its own. */
const chime = (index: number) => [0, 2, 4, 7].map((step, i) => bell(8 + (index % 4) + step, i * 0.08, 0.5, 0.07))

export function playCry(friend: Friend, after = 0): void {
  playTones(later(isSpecial(friend) ? chime(SPECIALS.indexOf(friend)) : CRIES[friend], after))
}
