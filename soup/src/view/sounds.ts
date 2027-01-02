import { bell, playTones, type Tone } from '../lib/audio'
import { hushBgm } from '../lib/bgm'
import { SPECIALS, isSpecial, type Animal, type Species } from '../rules/friends'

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
const cryOf = (species: Species) => (isSpecial(species) ? chime(SPECIALS.indexOf(species)) : CRIES[species])

const later = (tones: Tone[], by: number) => tones.map((t) => ({ ...t, at: (t.at ?? 0) + by }))

export function playCry(species: Species): void {
  playTones(cryOf(species))
}

/** The animal looks out of the pot, just after its treat has gone in. */
export function playPeek(animal: Animal): void {
  playTones(later(cryOf(animal), 0.5))
}

/** The bell on the shop door. */
export function playCustomer(): void {
  playTones([14, 17, 14, 17].map((n, i) => bell(n, 0.35 + i * 0.13, 0.6, 0.07)))
}

/** Steps on the floor, and at the seat a hello that the others answer. */
export function playMoveIn(species: Species, arrivesAt: number): void {
  playTones([0, 1, 2, 3, 4].map((i) => ({ freq: 300 + (i % 2) * 60, to: 220, at: 0.1 + (i * arrivesAt) / 5, length: 0.07, volume: 0.07, type: 'triangle' as const })))
  playTones(later(cryOf(species), arrivesAt))
  playTones([5, 9, 12, 16].map((n, i) => bell(n, arrivesAt + 0.25 + i * 0.1, i === 3 ? 1.2 : 0.5, 0.09)))
}

/** Everybody in a full room of the castle dances. */
export function playParty(): void {
  playTones([5, 7, 9, 12, 9, 12, 14].map((n, i) => bell(n, 0.3 + i * 0.13, 0.5, 0.09)))
}

export function playReveal(species: Species, granted: boolean): void {
  playTones([0, 0.12, 0.24, 0.36].map((at, i) => ({ freq: 180 + i * 40, to: 260 + i * 50, at, length: 0.09, volume: 0.1 })))
  playTones([5, 7, 9, 12].map((n, i) => bell(n, 0.6 + i * 0.07, 0.7, 0.1)))
  playTones(later(cryOf(species), 1.05))
  if (!granted) return
  hushBgm(3.4)
  const tune = [10, 9, 10, 12, 14, 12, 15]
  playTones(tune.map((n, i) => bell(n, 1.4 + i * 0.17, i === tune.length - 1 ? 1.4 : 0.4, 0.11)))
  playTones([0, 5, 7].map((n) => bell(n, 1.4 + 6 * 0.17, 1.6, 0.07)))
}

export function playNewIngredients(): void {
  playTones([7, 9, 12, 14, 17].map((n, i) => bell(n, 0.3 + i * 0.1, 0.5, 0.07)))
}
