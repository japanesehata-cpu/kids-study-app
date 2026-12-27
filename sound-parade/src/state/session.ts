import { companyAfter, type Company } from '../rules/company'
import { adapt } from '../rules/level'
import { COUNT_MAX, favouriteOf, sameMember, type Friend, type Instrument } from '../rules/members'
import { ROUNDS_PER_PARADE, answerOf, levelOf, makeRound, type Random } from '../rules/rounds'
import { UNIT_MAX, marchOf } from '../rules/score'
import { SONGS_MAX, type Save, type Song } from './save'

/** One's own parade, after the rounds. */
export const isFree = (save: Save): boolean => save.step >= ROUNDS_PER_PARADE

/** The first march of a parade brings the next one along. */
export const companyOf = (save: Save): Company => companyAfter(save.parades + (save.marched ? 1 : 0))

/** The next round, unless there is one already or it is time for one's own parade. */
export function begin(save: Save, random: Random): Save {
  if (save.round || isFree(save)) return save
  const { level, step, last } = save
  return { ...save, round: makeRound({ level: levelOf(level, step), last, company: companyOf(save) }, random) }
}

/** `count`: how often the child has hit the instrument. When it is right, the round is over
 * and gone from the save. */
export function answer(save: Save, count: number): { save: Save; right: boolean } {
  const { round } = save
  if (!round) return { save, right: false }
  const wanted = answerOf(round)
  if (count !== wanted.count) return { right: false, save: { ...save, round: { ...round, misses: round.misses + 1 } } }
  return { right: true, save: { ...save, ...adapt(save, round.misses === 0), round: null, step: save.step + 1, last: wanted } }
}

/** Puts a friend at the end of the unit, or, when it is full, in the place of the chosen one.
 * Returns where the friend stands now. */
export function enter(save: Save, friend: Friend, chosen: number): { save: Save; place: number } {
  if (!isFree(save)) return { save, place: chosen }
  const { row } = save
  if (row.length < UNIT_MAX) {
    const instrument = favouriteOf(friend, companyOf(save).instruments)
    return { save: { ...save, row: [...row, { friend, instrument, count: 1 }] }, place: row.length }
  }
  const place = Math.min(chosen, row.length - 1)
  return { save: { ...save, row: row.map((m, i) => (i === place ? { ...m, friend } : m)) }, place }
}

/** The chosen one plays as often as its instrument is hit. `anew`: this is the first hit. */
export function hit(save: Save, instrument: Instrument, chosen: number, anew: boolean): Save {
  if (!save.row[chosen]) return save
  return {
    ...save,
    row: save.row.map((m, i) => {
      if (i !== chosen) return m
      return { ...m, instrument, count: anew || instrument !== m.instrument ? 1 : Math.min(COUNT_MAX, m.count + 1) }
    }),
  }
}

const sameSong = (a: Song, b: Song | undefined): boolean => a.length === b?.length && a.every((m, i) => sameMember(m, b[i]))

/** Decided when the march begins, so that nothing is lost if the app is closed on the way. */
export function march(save: Save): Save {
  if (!isFree(save) || save.row.length === 0) return save
  const song = marchOf(save.row)
  const songs = sameSong(song, save.songs[0]) ? save.songs : [song, ...save.songs].slice(0, SONGS_MAX)
  return { ...save, marched: true, songs }
}

export function nextParade(save: Save): Save {
  if (!save.marched) return save
  return { ...save, parades: save.parades + 1, step: 0, round: null, row: [], marched: false }
}
