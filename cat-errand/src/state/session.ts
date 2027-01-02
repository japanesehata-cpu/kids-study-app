import { kindAfter, type Kind } from '../rules/level'
import { practiceOf } from '../rules/practice'
import type { Random } from '../rules/random'
import { makeRound, runOf, type Round, type Run } from '../rules/round'
import { scoreOf, type Score } from '../rules/score'
import type { Save } from './save'

const isKnown = (save: Save, kind: Kind) => kind === 'plain' || save.practised.includes(kind)

/** Goes on with the round that was left, or begins a new one. The first of a kind is for practice;
 * it even takes the place of one that was left, by a child who may not have understood it. */
export function play(save: Save, random: Random): Save {
  const { round, rounds } = save
  const kind = round?.kind ?? kindAfter(rounds)
  if (!isKnown(save, kind)) return round?.practice ? save : { ...save, round: practiceOf(kind) }
  return round ? save : { ...save, round: makeRound(rounds, random) }
}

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

export interface Arrival {
  score: Score
  /** The highest score before this errand. */
  best: number
}

/** The kitten starts. What will come of it is settled, and kept, at once. */
export function launch(save: Save): { save: Save; run: Run; arrival: Arrival | null } | null {
  const { round } = save
  if (!round || round.slots.every((card) => card === null)) return null
  const run = runOf(round)
  if (run.arrived) {
    const practised = round.practice && !isKnown(save, round.kind) ? [...save.practised, round.kind] : save.practised
    const score = scoreOf(run, save.row)
    return {
      run,
      save: { ...save, rounds: save.rounds + 1, row: score.row, best: Math.max(save.best, score.total), round: null, practised },
      arrival: { score, best: save.best },
    }
  }
  // To see first where a row goes wrong that was given like that is no try of the child's own.
  const asGiven = round.given !== null && round.slots.every((card, i) => card === round.given![i])
  return { run, save: { ...save, row: asGiven ? save.row : 0, round: { ...round, tries: round.tries + (asGiven ? 0 : 1) } }, arrival: null }
}
