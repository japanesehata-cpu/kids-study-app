import { bell, playTones, type Tone } from '../../shared/audio'
import { hushBgm } from '../../shared/bgm'
import type { GuestId } from '../rules/guests'
import { flowersOf } from '../rules/move'
import type { MovePlan } from '../rules/types'

/** Seconds from one step of the golden dance to the next. */
export const DANCE_BEAT = 0.5

/** The longest field; past this the notes would get shrill. */
const MOST_FLOWERS = 10

/** `bloomed` is the field's flower count after the turn. */
export function playTurnSounds(plan: MovePlan, target: number, bloomed: number): void {
  playTones([{ freq: 480, to: 720, length: 0.1, volume: 0.03 }])
  for (const { kind, stayed, moved } of plan.merges) {
    if (kind === 'merge') {
      // Climbs towards the magic number, so getting close can be heard.
      const height = Math.round(((stayed.value + moved.value) / target) * 7)
      playTones([bell(height, 0.07, 0.3), bell(height + 2, 0.14, 0.4, 0.07)])
    } else if (kind === 'eat') {
      playTones([0, 0.1, 0.2].map((at) => ({ freq: 300, to: 210, at: 0.08 + at, length: 0.08, volume: 0.11, type: 'triangle' as const })))
      playTones([10, 12, 14].map((n, i) => bell(n, 0.45 + i * 0.07, 0.3, 0.04)))
    } else if (kind === 'double') {
      // The same little phrase twice, the second time higher: "one more of the same".
      playTones([4, 6, 9, 11].map((n, i) => bell(n, 0.07 + i * 0.09, 0.4, 0.07)))
    }
  }
  if (plan.wakes.length > 0) playTones([16, 14, 19].map((n, i) => bell(n, 0.55 + i * 0.1, 0.5, 0.05)))
  const blooms = flowersOf(plan)
  if (blooms === 0) return
  // One step higher with every flower: the field audibly builds up to its finish.
  const lift = Math.min(bloomed, MOST_FLOWERS) - 1
  playTones([0, 2, 4, 5].map((n, i) => bell(5 + lift + n, 0.08 + i * 0.075, 0.8, 0.11)))
  playTones([bell(lift, 0.08, 1, 0.09), ...[14, 16, 18].map((n, i) => bell(n, 0.42 + i * 0.06, 0.35, 0.028))])
  if (blooms > 1) playTones([10, 12, 13, 15, 17, 20].map((n, i) => bell(n, 0.5 + i * 0.06, 0.6, 0.06)))
}

/** Over the flower's own chord: bells climbing up, higher still when a run is completed. */
export function playGolden(lap: boolean): void {
  playTones([12, 14, 15, 17, 19, ...(lap ? [20, 22, 24] : [])].map((n, i) => bell(n, 0.4 + i * 0.07, 0.5, 0.05)))
}

/** ココ raises her finger. */
export function playCue(): void {
  playTones([bell(14, 0, 0.4, 0.045), bell(17, 0.09, 0.5, 0.035)])
}

export function playStart(): void {
  playTones([0, 2, 4, 7].map((n, i) => bell(5 + n, i * 0.08, 0.45, 0.08)))
}

/** One flower's points going onto the pile: a step higher each time, brighter the more it is
 * worth. */
export function playCount(step: number, points: number): void {
  const note = 4 + Math.min(step, MOST_FLOWERS)
  playTones([bell(note, 0, 0.4, 0.1)])
  if (points > 10) playTones([bell(note + 7, 0.05, 0.35, 0.02 + points / 1500)])
}

/** The total, when there is nothing else to celebrate: still a friendly one. */
export function playTotal(): void {
  playTones([5, 7, 9].map((n, i) => bell(n, i * 0.1, 0.8, 0.09)))
}

/** The crown coming down. After a fanfare it joins in at its last chord. */
export function playRecord(afterFanfare: boolean): void {
  const at = afterFanfare ? 1.4 : 0.35
  playTones([12, 16, 19, 21, 24].map((n, i) => bell(n, at + i * 0.07, 0.8, 0.06)))
}

export function playMovedIn(): void {
  playTones([5, 7, 9, 12, 14, 16].map((n, i) => bell(n, i * 0.09, 0.6, 0.09)))
  playTones([bell(12, 0.6, 1, 0.07), bell(16, 0.6, 1, 0.06), bell(19, 0.6, 1.2, 0.05)])
}

/** Nobody has room left. Two soft low notes, and no more: it is not a scolding. */
export function playStuck(): void {
  playTones([{ ...bell(2, 0.35, 0.7, 0.1) }, { ...bell(0, 0.65, 1, 0.1) }])
}

/** A butterfly coming to sit beside the board. */
export function playHelper(): void {
  playTones([14, 16, 15, 17, 16, 19].map((n, i) => bell(n, 0.9 + i * 0.07, 0.3, 0.045)))
}

export function playComplete(): void {
  hushBgm(3.2)
  const tune: [note: number, at: number, length: number][] = [
    [5, 0, 0.3], [5, 0.16, 0.3], [7, 0.32, 0.3], [9, 0.48, 0.5], [7, 0.8, 0.3], [9, 0.96, 0.3], [12, 1.12, 1.6],
  ]
  playTones(tune.map(([n, at, length]) => bell(n, 0.05 + at, length, 0.12)))
  playTones([0, 5, 7, 9].map((n) => bell(n, 1.17, 1.8, 0.07)))
  playTones([15, 17, 19, 20].map((n, i) => bell(n, 1.35 + i * 0.08, 0.6, 0.03)))
}

/** What each guest brings to the fanfare as she glides in. */
const GUEST_TONES: Record<GuestId, Tone[]> = {
  smallPrincess: [14, 17, 19, 17, 21].map((n, i) => bell(n, i * 0.12, 0.6, 0.06)),
  rainbowQueen: Array.from({ length: 14 }, (_, i) => bell(5 + i, i * 0.055, 0.45, 0.05)),
  mermaid: [420, 560, 480, 700, 620, 860].map((freq, i) => ({ freq, to: freq * 2, at: i * 0.13, length: 0.09, volume: 0.08 })),
  ballerina: [12, 15, 12, 17, 15, 19].map((n, i) => bell(n, i * 0.14, 0.14, 0.08)),
}
/** Seconds after the total: together with her coming in (Celebration.tsx). */
const GUEST_ENTERS = 0.3

/** A longer and livelier fanfare, on the beat they dance to. */
export function playDance(guest: GuestId): void {
  playTones(GUEST_TONES[guest].map((tone) => ({ ...tone, at: GUEST_ENTERS + (tone.at ?? 0) })))
  hushBgm(5.6)
  const tune = [5, 7, 9, 10, 9, 12, 10, 12, 14, 12, 14, 15]
  playTones(tune.map((n, i) => bell(n, 0.05 + i * (DANCE_BEAT / 2), 0.45, 0.12)))
  for (let beat = 0; beat < 6; beat++) playTones([0, 4].map((n) => bell(n - (beat % 2 ? 1 : 0), 0.05 + beat * DANCE_BEAT, 0.5, 0.06)))
  const end = 0.05 + 6 * DANCE_BEAT
  playTones([5, 9, 12, 15, 17].map((n) => bell(n, end, 2, 0.07)))
  playTones([15, 17, 19, 20, 22, 24].map((n, i) => bell(n, end + 0.15 + i * 0.08, 0.7, 0.03)))
}

export function playPick(): void {
  playTones([bell(9, 0, 0.25, 0.08)])
}

export function playFlutter(): void {
  playTones([0, 1, 2, 3, 4].map((i) => bell(8 + i, i * 0.08, 0.35, 0.06)))
}
