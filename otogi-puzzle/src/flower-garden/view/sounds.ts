import { bell, playTones } from '../../shared/audio'
import { hushBgm } from '../../shared/bgm'
import { flowersOf } from '../rules/move'
import type { MovePlan } from '../rules/types'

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

export function playStart(): void {
  playTones([0, 2, 4, 7].map((n, i) => bell(5 + n, i * 0.08, 0.45, 0.08)))
}

export function playComplete(): void {
  hushBgm(3.2)
  const tune: [note: number, at: number, length: number][] = [
    [5, 0, 0.3], [5, 0.16, 0.3], [7, 0.32, 0.3], [9, 0.48, 0.5], [7, 0.8, 0.3], [9, 0.96, 0.3], [12, 1.12, 1.6],
  ]
  playTones(tune.map(([n, at, length]) => bell(n, 0.7 + at, length, 0.12)))
  playTones([0, 5, 7, 9].map((n) => bell(n, 1.82, 1.8, 0.07)))
  playTones([15, 17, 19, 20].map((n, i) => bell(n, 2.0 + i * 0.08, 0.6, 0.03)))
}

export function playVisitor(): void {
  playTones([12, 14, 12, 15].map((n, i) => bell(n, 2 + i * 0.13, 0.5, 0.06)))
}

export function playPick(): void {
  playTones([bell(9, 0, 0.25, 0.08)])
}

export function playFlutter(): void {
  playTones([0, 1, 2, 3, 4].map((i) => bell(8 + i, i * 0.08, 0.35, 0.06)))
}
