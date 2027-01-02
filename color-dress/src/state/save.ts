import { readJson, removeKey, writeJson } from '../lib/storage'
import { BOOK, COLORS, DISH_SIZE, DROPS, mixOf, sizeOf, type Color, type Drop, type Mix } from '../rules/colors'
import { DOWN_AFTER, UP_AFTER } from '../rules/level'
import { MAX_LEVEL, PARTS, noDishes, partsOf, wantedOf, type Dishes, type Order, type Part, type Wish } from '../rules/orders'
import { WEARERS, type Wearer } from '../rules/people'
import { countSolutions, plus } from '../rules/splits'

export const SAVE_KEY = 'color-dress:save:v1'

export interface Round extends Order {
  wearer: Wearer
  /** How often the drops were used up and it was not right yet. */
  tries: number
}

export type DressColors = Partial<Record<Part, Color>>
export interface Dress {
  wearer: Wearer
  colors: DressColors
  /** None for her own. */
  points: number
}

export interface Save {
  version: 1
  /** Dresses made for guests. Who comes, the odd ones and the yellow bottle follow from it. */
  dressed: number
  phase: 'order' | 'own' | 'ball'
  round: Round | null
  /** The dresses of this set, for the ball. */
  guests: readonly Dress[]
  /** The book: every color she has made, and how she made it first. */
  colors: Partial<Record<Color, Mix>>
  /** The dresses of her own, the oldest first. */
  closet: readonly DressColors[]
  level: number
  streak: number
  /** The wish of the dress before. */
  last: Wish
  /** So many dresses in a row were right at the first go. */
  row: number
  /** The most points for five dresses, and the same as it was before this ball. */
  best: number
  beaten: number
}

export function emptySave(): Save {
  return { version: 1, dressed: 0, phase: 'order', round: null, guests: [], colors: {}, closet: [], level: 0, streak: 0, last: {}, row: 0, best: 0, beaten: 0 }
}

export function writeSave(save: Save): void {
  writeJson(SAVE_KEY, save)
}

/** Forgets everything but the sound setting: the next visit is like the very first. */
export function eraseSave(): void {
  removeKey(SAVE_KEY)
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const isCount = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0
const isColor = (v: unknown): v is Color => typeof v === 'string' && Object.hasOwn(COLORS, v)
const isWearer = (v: unknown): v is Wearer => WEARERS.includes(v as Wearer)
const isMix = (v: unknown): v is Mix => Array.isArray(v) && v.length === DROPS.length && v.every(isCount)

function readParts<T>(raw: unknown, isValue: (v: unknown) => v is T): Partial<Record<Part, T>> | null {
  if (!isRecord(raw)) return null
  const entries = Object.entries(raw)
  return entries.every(([part, value]) => PARTS.includes(part as Part) && isValue(value)) ? (Object.fromEntries(entries) as Partial<Record<Part, T>>) : null
}

const readWish = (raw: unknown): Wish | null => readParts(raw, (v): v is Color | '?' => v === '?' || isColor(v))

function readDress(raw: unknown): Dress | null {
  if (!isRecord(raw) || !isWearer(raw.wearer)) return null
  const colors = readParts(raw.colors, isColor)
  return colors && { wearer: raw.wearer, colors, points: isCount(raw.points) ? raw.points : 0 }
}

/** A round that cannot be finished would hold her up for ever, so it is checked to the end. */
function readRound(raw: unknown, phase: Save['phase']): Round | null {
  if (!isRecord(raw) || !isWearer(raw.wearer) || !isMix(raw.shelf) || !isRecord(raw.dishes)) return null
  const kind = (['order', 'fix', 'surprise', 'own'] as const).find((each) => each === raw.kind)
  if (!kind || (kind === 'own') !== (phase === 'own')) return null
  const wish = readWish(raw.wish)
  if (!wish || partsOf(wish).length === 0) return null
  const dishes: Dishes = noDishes()
  for (const part of partsOf(wish)) {
    const drops = raw.dishes[part]
    if (!Array.isArray(drops) || drops.length > DISH_SIZE || !drops.every((drop) => DROPS.includes(drop))) return null
    dishes[part] = drops as Drop[]
  }
  const drops = partsOf(wish).map((part) => mixOf(dishes[part])).reduce(plus, raw.shelf)
  if (sizeOf(drops) > DISH_SIZE * PARTS.length || countSolutions(drops, wantedOf(wish)) === 0) return null
  return { kind, wearer: raw.wearer, wish, shelf: raw.shelf, dishes, tries: isCount(raw.tries) ? raw.tries : 0 }
}

const readList = <T>(raw: unknown, read: (item: unknown) => T | null): T[] => (Array.isArray(raw) ? raw.map(read).filter((item) => item !== null) : [])

/** Reads the save piece by piece: a damaged part goes back to its initial state without
 * taking the rest (above all, the book and her own dresses) with it. */
export function loadSave(): Save {
  const save = emptySave()
  const raw = readJson(SAVE_KEY)
  if (!isRecord(raw)) return save
  if (isRecord(raw.colors)) {
    const kept = raw.colors
    save.colors = Object.fromEntries(BOOK.filter((color) => isMix(kept[color])).map((color) => [color, kept[color] as Mix]))
  }
  save.closet = readList(raw.closet, (item) => readParts(item, isColor))
  if (isCount(raw.dressed)) save.dressed = raw.dressed
  if (isCount(raw.level) && raw.level <= MAX_LEVEL) save.level = raw.level
  // The first dress is for the first time only.
  if (save.dressed > 0) save.level = Math.max(1, save.level)
  if (Number.isInteger(raw.streak) && (raw.streak as number) < UP_AFTER && (raw.streak as number) > -DOWN_AFTER) save.streak = raw.streak as number
  save.guests = readList(raw.guests, readDress)
  save.last = readWish(raw.last) ?? {}
  for (const count of ['row', 'best', 'beaten'] as const) if (isCount(raw[count])) save[count] = raw[count]
  if (raw.phase === 'own' || raw.phase === 'ball') save.phase = raw.phase
  save.round = readRound(raw.round, save.phase)
  return save
}
