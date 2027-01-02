import type { Friend, Random } from '../rules/friends'
import { adapt } from '../rules/level'
import { GAME_SIZE, MAX_STEP, RECENT_MAX, makeRound, orderOf } from '../rules/rounds'
import type { Save } from './save'

export const isFinale = (save: Save): boolean => save.party.length >= GAME_SIZE

/** Somebody hides, unless somebody does already or all have been found. */
export function hide(save: Save, random: Random): Save {
  if (save.round || isFinale(save)) return save
  const { games, level, met, party, recent, order } = save
  const round = makeRound({ kind: order[party.length], games, level, met, avoid: [...party, ...recent] }, random)
  return { ...save, round }
}

export function guess(save: Save, friend: Friend): { save: Save; right: boolean } {
  const { round } = save
  if (!round) return { save, right: false }
  const right = friend === round.target
  // Only the first guess tells how well the clue was understood.
  const { level, streak } = round.step === 0 ? adapt(save, right) : save
  if (!right) return { right, save: { ...save, level, streak, round: { ...round, step: Math.min(MAX_STEP, round.step + 1) } } }
  const { target } = round
  return {
    right,
    save: {
      ...save, level, streak,
      round: null,
      party: [...save.party, target],
      met: save.met.includes(target) ? save.met : [...save.met, target],
      recent: [...save.recent.filter((f) => f !== target), target].slice(-RECENT_MAX),
    },
  }
}

/** Those of this game who had never been met before: they are the last in `met`. */
export function newcomers({ met, party }: Save): Friend[] {
  const before = met.findLastIndex((friend) => !party.includes(friend))
  return met.slice(before + 1)
}

/** After ばあ！ a new game can begin. */
export function finishGame(save: Save, random: Random): Save {
  if (!isFinale(save)) return save
  const games = save.games + 1
  return { ...save, games, party: [], round: null, order: orderOf(games, random) }
}
