import type { Rng } from './types'

/** The princesses who take turns coming to the golden dance (docs/functional-design.md 3.16). */
export const GUESTS = ['smallPrincess', 'rainbowQueen', 'mermaid', 'ballerina'] as const
export type GuestId = (typeof GUESTS)[number]

/** Somebody new while there is anybody left to meet, and after that never the same twice running. */
export function pickGuest(met: GuestId[], last: GuestId | null, rng: Rng): GuestId {
  const strangers = GUESTS.filter((guest) => !met.includes(guest))
  const choices = strangers.length > 0 ? strangers : GUESTS.filter((guest) => guest !== last)
  return choices[Math.floor(rng() * choices.length)]
}
