import { DISH_SIZE, DROPS, colorOf, mixOf, sizeOf, type Color, type Drop, type Mix } from '../rules/colors'
import { adapt } from '../rules/level'
import { makeOrder, makeOwn, partsOf, wrongParts, type Dishes, type Part, type Random } from '../rules/orders'
import { SET, guestOf, kindOf } from '../rules/people'
import type { DressColors, Round, Save } from './save'

/** She gets the yellow bottle at the first ball. */
export const hasYellow = ({ dressed, phase }: Pick<Save, 'dressed' | 'phase'>): boolean => dressed > SET || (dressed === SET && phase === 'order')

/** The next dress, unless there is one already or everybody is dancing. */
export function begin(save: Save, random: Random): Save {
  if (save.round || save.phase === 'ball') return save
  if (save.phase === 'own') return { ...save, round: { ...makeOwn(hasYellow(save), random), wearer: 'coco', tries: 0 } }
  const { level, dressed, last } = save
  const known = Object.keys(save.colors) as Color[]
  return { ...save, round: { ...makeOrder({ level, kind: kindOf(dressed), yellow: hasYellow(save), last, known }, random), wearer: guestOf(dressed), tries: 0 } }
}

/** `full`: this part takes no more. `notYet`: all used up, and some part looks different from
 * the wish. */
export type Outcome = 'moved' | 'full' | 'notYet' | 'done'

export interface Step {
  save: Save
  outcome: Outcome
  /** The dress when it is done, and its colors that are new in the book. */
  colors?: DressColors
  news?: Color[]
}

const move = (shelf: Mix, drop: Drop, by: 1 | -1): Mix => shelf.map((n, i) => (DROPS[i] === drop ? n + by : n)) as unknown as Mix
const paint = (dishes: Dishes, parts: readonly Part[]): DressColors => Object.fromEntries(parts.map((part) => [part, colorOf(mixOf(dishes[part]))]))

/** What both kinds of dress leave behind: its colors in the book, and itself for the ball. */
function finish(save: Save, { dishes, wish, wearer }: Round): { save: Save; colors: DressColors; news: Color[] } {
  const parts = partsOf(wish)
  const colors = paint(dishes, parts)
  const made = { ...save.colors }
  const news: Color[] = []
  for (const part of parts) {
    const color = colors[part]!
    if (color === 'white' || made[color]) continue
    made[color] = mixOf(dishes[part])
    news.push(color)
  }
  return { colors, news, save: { ...save, round: null, colors: made, guests: [...save.guests, { wearer, colors }] } }
}

/** One drop from the shelf into a part. Decides at once how it ends; showing it comes later.
 * Null when there is nothing to do. */
export function add(save: Save, part: Part, drop: Drop): Step | null {
  const { round } = save
  if (!round || !partsOf(round.wish).includes(part) || round.shelf[DROPS.indexOf(drop)] === 0) return null
  if (round.dishes[part].length >= DISH_SIZE) return { save, outcome: 'full' }
  const next: Round = { ...round, shelf: move(round.shelf, drop, -1), dishes: { ...round.dishes, [part]: [...round.dishes[part], drop] } }
  const moved = { ...save, round: next }
  // Her own dress is done when she leaves it as it is (finishOwn).
  if (next.kind === 'own' || sizeOf(next.shelf) > 0) return { save: moved, outcome: 'moved' }
  if (wrongParts(next).length > 0) return { save: { ...save, round: { ...next, tries: next.tries + 1 } }, outcome: 'notYet' }
  const done = finish(save, next)
  const dressed = save.dressed + 1
  return { ...done, outcome: 'done', save: { ...done.save, ...adapt(save, next.tries), dressed, last: next.wish, phase: dressed % SET === 0 ? 'own' : 'order' } }
}

/** And back onto the shelf. */
export function take(save: Save, part: Part, index: number): Save | null {
  const { round } = save
  const drop = round?.dishes[part][index]
  if (!round || !drop) return null
  return { ...save, round: { ...round, shelf: move(round.shelf, drop, 1), dishes: { ...round.dishes, [part]: round.dishes[part].filter((_, i) => i !== index) } } }
}

/** All drops are used, and no part was left out. */
export const isOwnReady = (round: Round): boolean => round.kind === 'own' && sizeOf(round.shelf) === 0 && wrongParts(round).length === 0

export function finishOwn(save: Save): Step | null {
  if (!save.round || !isOwnReady(save.round)) return null
  const done = finish(save, save.round)
  return { ...done, outcome: 'done', save: { ...done.save, phase: 'ball', closet: [...save.closet, done.colors] } }
}

/** After the ball, the next five. */
export function nextSet(save: Save): Save {
  return save.phase === 'ball' ? { ...save, phase: 'order', guests: [], round: null } : save
}
