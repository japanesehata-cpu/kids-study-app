import { bell, playTones, type Tone } from '../lib/audio'
import { hushBgm } from '../lib/bgm'
import { SPECIALS, isSpecial, type Animal, type Friend } from '../rules/islands'

/** Always the same, whether or not the road is joined now. */
export function playTurn(): void {
  playTones([{ freq: 420, to: 560, length: 0.07, volume: 0.07, type: 'triangle' }, bell(6, 0.05, 0.25, 0.04)])
}

/** Climbs with every cell of the road. */
export function playDraw(length: number): void {
  playTones([bell(2 + length, 0, 0.35, 0.06)])
}

export function playWithdraw(): void {
  playTones([{ freq: 520, to: 380, length: 0.09, volume: 0.06, type: 'triangle' }])
}

/** Hooves, for as long as it runs. */
export function playGallop(seconds: number): void {
  const beats: Tone[] = []
  for (let at = 0; at < seconds; at += 0.3) {
    for (const [i, late] of [0, 0.08].entries()) beats.push({ freq: 330 - i * 50, to: 220, at: at + late, length: 0.05, volume: 0.07, type: 'triangle' })
  }
  playTones(beats)
}

/** "Hm?", rising and friendly. */
export function playWonder(): void {
  playTones([{ freq: 480, to: 500, length: 0.12, volume: 0.09, type: 'triangle' }, { freq: 520, to: 760, at: 0.15, length: 0.2, volume: 0.09, type: 'triangle' }])
}

export function playStar(sum: number): void {
  playTones([bell(8 + (sum % 8), 0, 0.4, 0.04)])
}

export function playFidget(): void {
  playTones([0, 0.1, 0.2].map((at, i) => ({ freq: 700 + (i % 2) * 90, to: 760, at, length: 0.07, volume: 0.05, type: 'triangle' as const })))
}

/** Around the sky with a tail of stars. */
export function playFlight(): void {
  hushBgm(3)
  playTones([5, 7, 9, 10, 12, 14, 15, 17, 19, 17, 15, 14, 12].map((n, i) => bell(n, i * 0.14, 0.6, 0.07)))
}

export function playGate(): void {
  hushBgm(2)
  playTones([10, 12, 14, 17].map((n, i) => bell(n, i * 0.12, i === 3 ? 1.2 : 0.4, 0.1)))
}

/** One more on the pile, a step higher each time. */
export function playCount(step: number): void {
  playTones([bell(5 + step * 2, 0, 0.5, 0.1), bell(12 + step * 2, 0.05, 0.4, 0.035)])
}

export function playTotal(record: boolean): void {
  playTones([5, 7, 9].map((n, i) => bell(n, i * 0.09, 0.8, 0.09)))
  if (record) playTones([12, 16, 19, 21, 24].map((n, i) => bell(n, 0.35 + i * 0.08, 0.9, 0.06)))
}

export function playArrival(): void {
  hushBgm(3)
  playTones([7, 9, 10, 12, 14, 12, 15].map((n, i) => bell(n, 0.3 + i * 0.14, i === 6 ? 1.4 : 0.4, 0.1)))
}

const tri = (freq: number, to: number, at: number, length: number, volume = 0.1): Tone => ({ freq, to, at, length, volume, type: 'triangle' })

// Gentle cries, all synthesized; none of them sounds sad.
const CRIES: Record<Animal, Tone[]> = {
  rabbit: [{ freq: 900, to: 1250, length: 0.09, volume: 0.09 }, { freq: 950, to: 1350, at: 0.13, length: 0.1, volume: 0.09 }],
  kitten: [tri(620, 940, 0, 0.16, 0.08), tri(940, 560, 0.15, 0.26, 0.08)],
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
