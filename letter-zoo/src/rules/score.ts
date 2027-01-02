import { findsOf, nameOf, type Finds } from './animals'
import type { Word } from './board'
import { shownLetters, type Round } from './round'

/* Points (docs/functional-design.md 3.11): all of them tens, so that a five-year-old can read
 * and compare them. */

const HELPED = 10
/** Found without help, one after another: worth more and more, up to the last of these. */
const ALONE = [20, 30, 40, 50]
/** For every letter of an English name that the card did not show. */
const HIDDEN = 10

/** What finding this word brings. `run`: how many before it were found without help. */
export function pointsFor({ animal, lang }: Word, finds: Finds, run: number, helped: boolean): number {
  if (helped) return HELPED
  const hidden = lang === 'en' ? shownLetters(nameOf(animal, lang), findsOf(finds, animal, lang)).filter((shown) => !shown).length : 0
  return ALONE[Math.min(run, ALONE.length - 1)] + hidden * HIDDEN
}

export const isAlone = (points: number): boolean => points > HELPED

export const scoreOf = (round: Round): number => round.boards.flatMap((b) => b.words).reduce((sum, w) => sum + (w.points ?? 0), 0)
