import type { Random } from '../rules/random'
import { draw, makeRound, runOf, type Kind, type Run } from '../rules/round'
import { scoreOf, type Score } from '../rules/score'
import type { Save } from './save'

/** Goes on with the round that was left, or begins a new one. */
export const play = (save: Save, random: Random): Save => (save.round ? save : { ...save, round: makeRound(save.rounds, random) })

export function turnPiece(save: Save, cell: number): Save {
  const { round } = save
  if (!round || round.kind === 'stars' || !round.pieces[cell]) return save
  return { ...save, round: { ...round, pieces: round.pieces.map((piece, i) => (piece && i === cell ? { ...piece, turn: piece.turn + 1 } : piece)) } }
}

export function drawTo(save: Save, cell: number): Save {
  const { round } = save
  if (round?.kind !== 'stars') return save
  const next = draw(round, cell)
  return next === round ? save : { ...save, round: next }
}

export interface Arrival {
  kind: Kind
  score: Score
  /** The highest score before this round. */
  best: number
}

/** The unicorn starts. What will come of it is settled, and kept, at once. */
export function launch(save: Save): { save: Save; run: Run; arrival: Arrival | null } | null {
  const { round } = save
  if (!round) return null
  const run = runOf(round)
  if (!run.arrived) return { run, save: { ...save, row: 0, round: { ...round, tries: round.tries + 1 } }, arrival: null }
  const score = scoreOf(round, run, save.row)
  return {
    run,
    save: { ...save, rounds: save.rounds + 1, row: score.row, best: Math.max(save.best, score.total), round: null },
    arrival: { kind: round.kind, score, best: save.best },
  }
}
