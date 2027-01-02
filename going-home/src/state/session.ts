import { adapt } from '../rules/level'
import { ROUNDS_PER_TRIP, isStuck, leftOf, makeRound, type Random } from '../rules/rounds'
import { fits, wayOf, type Tool, type Way } from '../rules/tools'
import type { Save } from './save'

export const isHome = (save: Save): boolean => save.step >= ROUNDS_PER_TRIP

/** The next round, unless there is one already or the cat is at home. */
export function begin(save: Save, random: Random): Save {
  if (save.round || isHome(save)) return save
  return { ...save, round: makeRound(save, random) }
}

/** `crossed`: on the other side. `slipped`: back where she was. `returned`: back before the
 * first place with all the tools, because none of the rest would have helped. */
export type Outcome = 'crossed' | 'slipped' | 'returned'

export interface Use {
  save: Save
  outcome: Outcome
  /** Found for the first time. */
  found: Way | null
}

/** Decides at once how it ends. Showing it comes later. Null when the tool is not there. */
export function use(save: Save, tool: Tool): Use | null {
  const { round } = save
  if (!round || !leftOf(round).includes(tool)) return null
  const place = round.places[round.used.length]
  if (!fits(tool, place)) {
    const slipped = { ...round, slips: round.slips + 1 }
    if (isStuck(round)) return { outcome: 'returned', found: null, save: { ...save, round: { ...slipped, used: [], here: 0, returns: round.returns + 1 } } }
    return { outcome: 'slipped', found: null, save: { ...save, round: { ...slipped, here: round.here + 1 } } }
  }
  const way = wayOf(place, tool)
  const found = save.album.includes(way) ? null : way
  const album = found ? [...save.album, way] : save.album
  const used = [...round.used, tool]
  if (used.length < round.places.length) return { outcome: 'crossed', found, save: { ...save, album, round: { ...round, used, here: 0 } } }
  return { outcome: 'crossed', found, save: { ...save, album, ...adapt(save, round.slips), round: null, step: save.step + 1, last: round.places } }
}

/** Out of the house again. The gift of this trip is there from now on. */
export function nextTrip(save: Save): Save {
  if (!isHome(save)) return save
  return { ...save, trips: save.trips + 1, step: 0, round: null }
}
