import { bell, playTones, type Tone } from '../lib/audio'
import { hushBgm } from '../lib/bgm'
import { SPECIALS, isSpecial, type Animal, type Friend } from '../rules/town'

/** Climbs with every card, whether or not it is the right one. */
export function playLay(before: number): void {
  playTones([{ freq: 420, to: 560, length: 0.07, volume: 0.07, type: 'triangle' }, bell(5 + before, 0.04, 0.3, 0.06)])
}

export function playTakeBack(): void {
  playTones([{ freq: 520, to: 380, length: 0.09, volume: 0.07, type: 'triangle' }])
}

export function playNoRoom(): void {
  playTones([0, 0.09].map((at) => ({ freq: 300, to: 270, at, length: 0.06, volume: 0.07, type: 'triangle' as const })))
}

export function playHop(count: number): void {
  playTones([{ freq: 300 + count * 40, to: 520 + count * 40, length: 0.12, volume: 0.07, type: 'triangle' }, { freq: 240, to: 180, at: 0.34, length: 0.05, volume: 0.06, type: 'triangle' }])
}

export function playLeap(): void {
  playTones([{ freq: 320, to: 980, length: 0.34, volume: 0.08, type: 'triangle' }, { freq: 980, to: 420, at: 0.34, length: 0.26, volume: 0.05, type: 'triangle' }])
}

export function playTake(): void {
  playTones([bell(12, 0, 0.4, 0.08), bell(14, 0.08, 0.5, 0.08)])
}

/** Into the pond: a plop and bubbles. */
export function playSplash(): void {
  playTones([
    { freq: 620, to: 140, length: 0.16, volume: 0.13 },
    ...[0.18, 0.28, 0.36, 0.52, 0.6].map((at, i) => ({ freq: 420 + i * 90, to: 760 + i * 110, at, length: 0.07, volume: 0.07 })),
  ])
}

/** Against the rock: a hollow knock, and little stars. */
export function playBump(): void {
  playTones([{ freq: 210, to: 120, length: 0.12, volume: 0.15, type: 'triangle' }, ...[17, 15, 17, 15, 17].map((n, i) => bell(n, 0.2 + i * 0.13, 0.25, 0.03))])
}

/** Whoa, whoa, on the edge. */
export function playTeeter(): void {
  playTones([0, 0.24, 0.48, 0.72].map((at, i) => ({ freq: i % 2 ? 620 : 480, to: i % 2 ? 480 : 640, at, length: 0.2, volume: 0.07, type: 'triangle' as const })))
}

/** "Hm?", rising and friendly. */
export function playWonder(): void {
  playTones([{ freq: 480, to: 500, length: 0.12, volume: 0.09, type: 'triangle' }, { freq: 520, to: 760, at: 0.15, length: 0.2, volume: 0.09, type: 'triangle' }])
}

/** Magic takes the kitten back. */
export function playSwirl(): void {
  playTones([10, 12, 14, 16, 18].map((n, i) => bell(n, i * 0.05, 0.3, 0.04)))
}

export function playFidget(): void {
  playTones([0, 0.1, 0.2].map((at, i) => ({ freq: 700 + (i % 2) * 90, to: 760, at, length: 0.07, volume: 0.05, type: 'triangle' as const })))
}

export function playGive(): void {
  hushBgm(3)
  playTones([10, 12, 14, 12, 14, 17].map((n, i) => bell(n, i * 0.13, i === 5 ? 1.3 : 0.4, 0.1)))
}

/** Around the sky with a tail of stars. */
export function playFlight(): void {
  hushBgm(3)
  playTones([5, 7, 9, 10, 12, 14, 15, 17, 19, 17, 15, 14, 12].map((n, i) => bell(n, i * 0.15, 0.6, 0.07)))
}

/** The windows light up, and the fireworks go off. */
/** One more on the pile, a step higher each time. */
export function playCount(step: number): void {
  playTones([bell(5 + step * 2, 0, 0.5, 0.1), bell(12 + step * 2, 0.05, 0.4, 0.035)])
}

export function playTotal(record: boolean): void {
  playTones([5, 7, 9].map((n, i) => bell(n, i * 0.09, 0.8, 0.09)))
  if (record) playTones([12, 16, 19, 21, 24].map((n, i) => bell(n, 0.35 + i * 0.08, 0.9, 0.06)))
}

export function playArrival(): void {
  hushBgm(3.5)
  playTones([
    ...[7, 9, 10, 12, 14, 12, 15].map((n, i) => bell(n, 0.5 + i * 0.14, i === 6 ? 1.4 : 0.4, 0.1)),
    ...[0, 1, 2, 3].flatMap((i): Tone[] => [{ freq: 130, to: 60, at: 0.72 + i * 0.42, length: 0.22, volume: 0.09, type: 'triangle' }, { freq: 1500, to: 900, at: 0.8 + i * 0.42, length: 0.25, volume: 0.015 }]),
  ])
}

const tri = (freq: number, to: number, at: number, length: number, volume = 0.1): Tone => ({ freq, to, at, length, volume, type: 'triangle' })

// Gentle cries, all synthesized; none of them sounds sad.
const CRIES: Record<Animal, Tone[]> = {
  rabbit: [{ freq: 900, to: 1250, length: 0.09, volume: 0.09 }, { freq: 950, to: 1350, at: 0.13, length: 0.1, volume: 0.09 }],
  unicorn: [tri(700, 1100, 0, 0.18, 0.08), tri(1100, 820, 0.18, 0.2, 0.08)],
  bear: [tri(250, 330, 0, 0.18, 0.13), tri(330, 240, 0.2, 0.24, 0.13)],
  squirrel: [0, 0.08, 0.16].map((at) => ({ freq: 1200, to: 1500, at, length: 0.05, volume: 0.08 })),
  chick: [{ freq: 1700, to: 2200, length: 0.07, volume: 0.06 }, { freq: 1700, to: 2300, at: 0.14, length: 0.08, volume: 0.06 }],
  penguin: [tri(520, 640, 0, 0.1, 0.09), tri(480, 700, 0.14, 0.16, 0.09)],
  owl: [{ freq: 440, to: 410, length: 0.14, volume: 0.13 }, { freq: 460, to: 390, at: 0.24, length: 0.34, volume: 0.13 }],
  sheep: [0, 0.09, 0.18, 0.27].map((at) => tri(560, 500, at, 0.09, 0.08)),
  lion: [tri(220, 420, 0, 0.22, 0.12), tri(420, 260, 0.2, 0.3, 0.12)],
  dragon: [tri(300, 780, 0, 0.26, 0.1), tri(780, 980, 0.26, 0.14, 0.08)],
  puppy: [tri(480, 760, 0, 0.08, 0.11), tri(480, 780, 0.16, 0.09, 0.11)],
}
/** Little bells for the others, each on a note of its own. */
const chime = (index: number) => [0, 2, 4, 7].map((step, i) => bell(8 + (index % 4) + step, i * 0.08, 0.5, 0.07))

export function playCry(friend: Friend): void {
  playTones(isSpecial(friend) ? chime(SPECIALS.indexOf(friend)) : CRIES[friend])
}
