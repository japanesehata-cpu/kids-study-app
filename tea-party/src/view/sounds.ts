import { bell, playTones, type Tone } from '../lib/audio'
import { hushBgm } from '../lib/bgm'
import { SPECIALS, isSpecial, type Animal, type Guest } from '../rules/guests'

export function playHold(): void {
  playTones([{ freq: 520, to: 700, length: 0.08, volume: 0.05 }])
}

/** Climbs with every treat, and goes on doing so after the voice has stopped counting. It
 * must not sound any different when the number is right. */
export function playPlace(count: number): void {
  playTones([{ freq: 420, to: 260, length: 0.08, volume: 0.09 }, bell(3 + count, 0.02, 0.4, 0.07)])
}

export function playTakeOff(): void {
  playTones([{ freq: 420, to: 640, length: 0.1, volume: 0.07 }])
}

/** The plate is full: the treat bounces off. */
export function playBoing(): void {
  playTones([{ freq: 260, to: 520, length: 0.12, volume: 0.1, type: 'triangle' }, { freq: 520, to: 300, at: 0.12, length: 0.14, volume: 0.08, type: 'triangle' }])
}

export function playBell(): void {
  playTones([bell(17, 0, 0.9, 0.12), bell(17, 0.16, 1.1, 0.1)])
}

export function playGiggle(): void {
  playTones([0, 0.11, 0.22, 0.33].map((at, i) => ({ freq: 780 - i * 40, to: 960 - i * 40, at, length: 0.08, volume: 0.08, type: 'triangle' as const })))
}

/** "Hm?", rising and friendly. */
export function playWonder(at = 0.35): void {
  playTones([{ freq: 480, to: 500, at, length: 0.12, volume: 0.09, type: 'triangle' }, { freq: 520, to: 760, at: at + 0.15, length: 0.2, volume: 0.09, type: 'triangle' }])
}

const munches = (count: number): Tone[] =>
  Array.from({ length: count }, (_, i) => ({ freq: 300 + i * 25, to: 200, at: 0.35 + i * 0.12, length: 0.07, volume: 0.11, type: 'triangle' }))

export function playEat(count: number): void {
  playTones(munches(count))
}

/** "Uh-uh": low and soft, unlike anything that is heard when the number is right. */
export function playNotYet(): void {
  playTones([{ freq: 330, to: 290, length: 0.2, volume: 0.12, type: 'triangle' }, { freq: 300, to: 250, at: 0.28, length: 0.3, volume: 0.12, type: 'triangle' }])
}

export function playNewcomer(guest: Guest): void {
  playTones(later(cryOf(guest), 0.5))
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
const cryOf = (guest: Guest) => (isSpecial(guest) ? chime(SPECIALS.indexOf(guest)) : CRIES[guest])

const later = (tones: Tone[], by: number) => tones.map((t) => ({ ...t, at: (t.at ?? 0) + by }))

export function playCry(guest: Guest): void {
  playTones(cryOf(guest))
}

export function playTransformation(guest: Guest): void {
  playTones([5, 7, 9, 12].map((n, i) => bell(n, 1 + i * 0.07, 0.7, 0.09)))
  playTones(later(cryOf(guest), 1.35))
  hushBgm(3.2)
  const tune = [10, 12, 14, 12, 15]
  playTones(tune.map((n, i) => bell(n, 1.4 + i * 0.17, i === tune.length - 1 ? 1.4 : 0.4, 0.11)))
  playTones([0, 5, 7].map((n) => bell(n, 1.4 + 4 * 0.17, 1.6, 0.07)))
}
