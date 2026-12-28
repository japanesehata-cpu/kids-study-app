import { companyAfter } from '../rules/company'
import { adapt } from '../rules/level'
import { sameMember, type Member } from '../rules/members'
import { ROUNDS_PER_PARADE, answerOf, levelOf, makeRound, type Random } from '../rules/rounds'
import { MADE, marchOf } from '../rules/score'
import { SONGS_MAX, type Save, type Song } from './save'

/** One's own parade, after the rounds. */
export const isMaking = (save: Save): boolean => save.step >= ROUNDS_PER_PARADE

/** The next round, unless there is one already or it is time for one's own parade. */
export function begin(save: Save, random: Random): Save {
  if (save.round || isMaking(save)) return save
  const { level, step, last, parades } = save
  return { ...save, round: makeRound({ level: levelOf(level, step), last, company: companyAfter(parades) }, random) }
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

const sameSong = (a: Song, b: Song | undefined): boolean => a.length === b?.length && a.every((m, i) => sameMember(m, b[i]))

/** Decided when the march begins, so that nothing is lost if the app is closed on the way. */
export function march(save: Save, unit: Member[]): Save {
  if (!isMaking(save) || unit.length !== MADE) return save
  const song = marchOf(unit)
  const songs = sameSong(song, save.songs[0]) ? save.songs : [song, ...save.songs].slice(0, SONGS_MAX)
  return { ...save, marched: true, songs }
}

export function nextParade(save: Save): Save {
  if (!save.marched) return save
  return { ...save, parades: save.parades + 1, step: 0, round: null, marched: false }
}
