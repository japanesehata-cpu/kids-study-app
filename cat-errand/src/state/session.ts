import type { Random } from '../rules/random'
import { makeRound, runOf, type Round, type Run } from '../rules/round'
import type { Save } from './save'

/** Goes on with the round that was left, or begins a new one. */
export const play = (save: Save, random: Random): Save => (save.round ? save : { ...save, round: makeRound(save.rounds, random) })

const withSlot = (save: Save, round: Round, place: number, card: number | null): Save => ({ ...save, round: { ...round, slots: round.slots.map((old, i) => (i === place ? card : old)) } })

/** Into the first empty place. The same save when there is none, or the card is in the row already. */
export function layCard(save: Save, card: number): Save {
  const { round } = save
  const place = round ? round.slots.indexOf(null) : -1
  return !round || place < 0 || !round.hand[card] || round.slots.includes(card) ? save : withSlot(save, round, place, card)
}

/** Back to the hand. The place stays empty, so that another card can take it. */
export function takeCard(save: Save, place: number): Save {
  const { round } = save
  return !round || (round.slots[place] ?? null) === null ? save : withSlot(save, round, place, null)
}

/** The kitten starts. What will come of it is settled, and kept, at once. */
export function launch(save: Save): { save: Save; run: Run } | null {
  const { round } = save
  if (!round || round.slots.every((card) => card === null)) return null
  const run = runOf(round)
  if (run.arrived) return { run, save: { ...save, rounds: save.rounds + 1, round: null } }
  // To see first where a row goes wrong that was given like that is no try of the child's own.
  const asGiven = round.given !== null && round.slots.every((card, i) => card === round.given![i])
  return { run, save: { ...save, round: { ...round, tries: round.tries + (asGiven ? 0 : 1) } } }
}
