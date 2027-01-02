import { CELL_COUNT, FIELDS, FIELD_ORDER, TWIST_SETS, TWIST_VALUES } from '../rules/fields'
import { PLANTED_MAX, type Garden } from '../rules/garden'
import { GUESTS, type GuestId } from '../rules/guests'
import { arrivesAt } from '../rules/residents'
import type { Board, Cells, FieldId, Piece, Twist } from '../rules/types'
import { readJson, removeKey, writeJson } from '../../shared/storage'

export const SAVE_KEY = 'puzzle-games:flower-garden:v1'

export type GuideId = 'basic' | 'butterfly' | 'coco' | Twist
const TWISTS = Object.keys(TWIST_VALUES) as Twist[]
const GUIDES: GuideId[] = ['basic', 'butterfly', 'coco', ...TWISTS]

export interface Save {
  version: 1
  lastField: FieldId
  lastTarget: number | null
  /** What the last field brought the time before; empty until it is first opened. */
  lastTwists: Twist[]
  clearedFields: FieldId[]
  seenGuides: GuideId[]
  /** Of every field that has ended: what brings new residents to the garden. */
  points: number
  /** The highest score of each field. */
  best: Partial<Record<FieldId, number>>
  /** The princesses who have come to a golden dance, in the order they were met. */
  metGuests: GuestId[]
  lastGuest: GuestId | null
  boards: Partial<Record<FieldId, Board>>
  garden: Garden
}

export function emptySave(): Save {
  return {
    version: 1,
    lastField: 'first',
    lastTarget: null,
    lastTwists: [],
    clearedFields: [],
    seenGuides: [],
    points: 0,
    best: {},
    metGuests: [],
    lastGuest: null,
    boards: {},
    garden: { total: 0, recent: [], golden: [] },
  }
}

/** Forgets everything, the garden included: the next visit is like the very first. */
export function eraseSave(): void {
  removeKey(SAVE_KEY)
}

type StoredPiece = Omit<Piece, 'id'>
const strip = (p: Piece): StoredPiece => ({ kind: p.kind, value: p.value })

export function writeSave(save: Save): void {
  const boards = Object.fromEntries(
    Object.entries(save.boards).map(([field, b]) => [
      field,
      { field: b.field, target: b.target, twists: b.twists, cells: b.cells.map((p) => p && strip(p)), next: strip(b.next), bloomed: b.bloomed, golden: b.golden, missed: b.missed, helper: b.helper },
    ]),
  )
  writeJson(SAVE_KEY, { ...save, boards })
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null
const isCount = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0
const isField = (v: unknown): v is FieldId => FIELD_ORDER.includes(v as FieldId)
const isGuest = (v: unknown): v is GuestId => GUESTS.includes(v as GuestId)
const isTarget = (v: unknown): v is number => Object.values(FIELDS).some((f) => f.targets.includes(v as number))

function readPiece(raw: unknown, target: number, id: number): Piece | null {
  if (!isRecord(raw) || !isCount(raw.value) || raw.value < 1) return null
  if (raw.kind === 'fairy' && raw.value < target) return { id, kind: 'fairy', value: raw.value }
  const twist = TWISTS.find((t) => t === raw.kind)
  return twist && TWIST_VALUES[twist].includes(raw.value) ? { id, kind: twist, value: raw.value } : null
}

/** One of the known combinations, or null. */
function readTwists(raw: unknown): Twist[] | null {
  return (Array.isArray(raw) && TWIST_SETS.find((set) => set.join() === raw.join())) || null
}

/** A board from before twists were saved gets what its field starts with. */
function twistsOf(field: FieldId, raw: unknown): Twist[] {
  if (field === 'various') return readTwists(raw) ?? TWIST_SETS[0]
  return field === 'caterpillar' ? ['caterpillar'] : []
}

/** Flowers from before golden ones existed are ordinary. */
const isGolden = (raw: unknown, i: number): boolean => Array.isArray(raw) && raw[i] === true

function readBoard(field: FieldId, raw: unknown): Board | null {
  if (!isRecord(raw) || !Array.isArray(raw.cells) || raw.cells.length !== CELL_COUNT) return null
  const target = raw.target as number
  if (!FIELDS[field].targets.includes(target) || !isCount(raw.bloomed)) return null
  const cells: Cells = []
  for (const [i, cell] of raw.cells.entries()) {
    const piece = cell === null ? null : readPiece(cell, target, i + 1)
    if (cell !== null && !piece) return null
    cells.push(piece)
  }
  const next = readPiece(raw.next, target, CELL_COUNT + 1)
  if (!next || cells.every((p) => !p)) return null
  const golden = Array.from({ length: raw.bloomed }, (_, i) => isGolden(raw.golden, i))
  return { field, target, twists: twistsOf(field, raw.twists), cells, next, bloomed: raw.bloomed, golden, missed: raw.missed === true, helper: raw.helper === true, nextId: CELL_COUNT + 2 }
}

/** Before there were points, the first six came for this many flowers. */
const CAME_FOR_FLOWERS = [5, 15, 30, 50, 80, 120]

/** Nobody who already lives in the garden may be gone, and nobody new be there unannounced. */
function pointsFromFlowers(total: number): number {
  const here = CAME_FOR_FLOWERS.filter((at) => total >= at).length
  return here > 0 ? arrivesAt(here - 1) : total * 10
}

/** Reads the save piece by piece: a damaged part goes back to its initial state without
 * taking the rest (above all, the child's garden) with it. */
export function loadSave(): Save {
  const save = emptySave()
  const raw = readJson(SAVE_KEY)
  if (!isRecord(raw)) return save
  if (isField(raw.lastField)) save.lastField = raw.lastField
  if (isTarget(raw.lastTarget)) save.lastTarget = raw.lastTarget
  if (Array.isArray(raw.clearedFields)) save.clearedFields = FIELD_ORDER.filter((f) => (raw.clearedFields as unknown[]).includes(f))
  if (Array.isArray(raw.seenGuides)) save.seenGuides = GUIDES.filter((g) => (raw.seenGuides as unknown[]).includes(g))
  if (Array.isArray(raw.metGuests)) save.metGuests = [...new Set(raw.metGuests.filter(isGuest))]
  if (isGuest(raw.lastGuest)) save.lastGuest = raw.lastGuest
  if (isRecord(raw.boards)) {
    for (const field of FIELD_ORDER) {
      const board = readBoard(field, raw.boards[field])
      if (board) save.boards[field] = board
    }
  }
  save.lastTwists = readTwists(raw.lastTwists) ?? save.boards.various?.twists ?? []
  if (isRecord(raw.garden)) {
    const stored = Array.isArray(raw.garden.recent) ? raw.garden.recent : []
    const { golden } = raw.garden
    const flowers = stored.flatMap((flower, i) => (isTarget(flower) ? [{ flower, golden: isGolden(golden, i) }] : [])).slice(-PLANTED_MAX)
    const recent = flowers.map((f) => f.flower)
    const total = isCount(raw.garden.total) ? raw.garden.total : 0
    save.garden = { total: Math.max(total, recent.length), recent, golden: flowers.map((f) => f.golden) }
  }
  save.points = isCount(raw.points) ? raw.points : pointsFromFlowers(save.garden.total)
  for (const field of FIELD_ORDER) {
    const best = isRecord(raw.best) ? raw.best[field] : undefined
    if (isCount(best) && best > 0) save.best[field] = best
  }
  return save
}
