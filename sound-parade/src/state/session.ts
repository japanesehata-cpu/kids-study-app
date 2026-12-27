import { companyAfter, rowSizeOf, type Company } from '../rules/company'
import { adapt } from '../rules/level'
import { favouriteOf, sameMember, type Friend, type Instrument, type Member } from '../rules/members'
import { ROUNDS_PER_PARADE, answerOf, isFull, kindsOf, makeRound, type Random, type Round } from '../rules/rounds'
import { SONGS_MAX, type Save, type Song } from './save'

/** One's own parade, after the rounds. */
export const isFree = (save: Save): boolean => save.step >= ROUNDS_PER_PARADE

/** The first march of a parade brings the next one along. */
export const companyOf = (save: Save): Company => companyAfter(save.parades + (save.marched ? 1 : 0))

/** The next round, unless there is one already or it is time for one's own parade. */
export function begin(save: Save, random: Random): Save {
  if (save.round || isFree(save)) return save
  const { level, last } = save
  return { ...save, round: makeRound({ kind: save.kinds[save.step], level, last, company: companyOf(save) }, random) }
}

/** `round` is the round after the try, also when it is over and gone from the save. */
export function choose(save: Save, option: Member): { save: Save; right: boolean; round: Round | null } {
  const { round } = save
  if (!round) return { save, right: false, round: null }
  if (!sameMember(option, answerOf(round))) {
    const next = { ...round, misses: round.misses + 1, clean: false }
    return { right: false, round: next, save: { ...save, round: next } }
  }
  const next = { ...round, filled: round.filled + 1, misses: 0 }
  if (!isFull(next)) return { right: true, round: next, save: { ...save, round: next } }
  // For copying, the first one was "the answer": it is not to come first again.
  const last = round.members[round.open[0]]
  return { right: true, round: next, save: { ...save, ...adapt(save, next.clean), round: null, step: save.step + 1, last } }
}

/** Puts a friend at the end of the row, or, when it is full, in the place of the chosen one.
 * Returns where the friend stands now. */
export function enter(save: Save, friend: Friend, chosen: number): { save: Save; place: number } {
  if (!isFree(save)) return { save, place: chosen }
  const { row } = save
  if (row.length < rowSizeOf(save.parades)) {
    const instrument = favouriteOf(friend, companyOf(save).instruments)
    return { save: { ...save, row: [...row, { friend, instrument }] }, place: row.length }
  }
  const place = Math.min(chosen, row.length - 1)
  return { save: { ...save, row: row.map((m, i) => (i === place ? { ...m, friend } : m)) }, place }
}

export function take(save: Save, instrument: Instrument, chosen: number): Save {
  if (!save.row[chosen]) return save
  return { ...save, row: save.row.map((m, i) => (i === chosen ? { ...m, instrument } : m)) }
}

const sameSong = (a: Song, b: Song | undefined): boolean => a.length === b?.length && a.every((m, i) => sameMember(m, b[i]))

/** Decided when the march begins, so that nothing is lost if the app is closed on the way. */
export function march(save: Save): Save {
  if (!isFree(save) || save.row.length === 0) return save
  const songs = sameSong(save.row, save.songs[0]) ? save.songs : [save.row, ...save.songs].slice(0, SONGS_MAX)
  return { ...save, marched: true, songs }
}

export function nextParade(save: Save, random: Random): Save {
  if (!save.marched) return save
  const parades = save.parades + 1
  return { ...save, parades, step: 0, kinds: kindsOf(parades, random), round: null, row: [], marched: false }
}
